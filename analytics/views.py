from django.shortcuts import render
from django.db.models import Sum, Min, Max, Count

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import ServiceUsage
from .serializers import (
    ServiceUsageSerializer,
    UsageFilterSerializer,
)


FAILURE_WARNING_THRESHOLD = 5.0


def dashboard(request):
    return render(request, "analytics/dashboard.html")


def percentage(value, total):
    return round(value * 100 / total, 2) if total else None


def aggregate_fields():
    return {
        "total_requests": Sum("total_requests", default=0),
        "successful_requests": Sum(
            "successful_requests", default=0
        ),
        "failed_requests": Sum("failed_requests", default=0),
    }


def add_rates(data):
    total = data["total_requests"]

    data["success_rate"] = percentage(
        data["successful_requests"], total
    )

    data["failure_rate"] = percentage(
        data["failed_requests"], total
    )

    return data


class ServiceUsageViewSet(viewsets.ModelViewSet):

    queryset = ServiceUsage.objects.all().order_by(
        "-usage_date", "service_name", "id"
    )

    serializer_class = ServiceUsageSerializer

    def get_queryset(self):
        queryset = super().get_queryset()

        if self.action not in ("list", "summary"):
            return queryset

        filters = UsageFilterSerializer(
            data=self.request.query_params
        )

        filters.is_valid(raise_exception=True)
        params = filters.validated_data

        service = params.get("service", "")
        search = params.get("search", "")
        start_date = params.get("start_date")
        end_date = params.get("end_date")

        if service and service.lower() != "all":
            queryset = queryset.filter(
                service_name__iexact=service
            )

        if search:
            queryset = queryset.filter(
                service_name__icontains=search
            )

        if start_date:
            queryset = queryset.filter(
                usage_date__gte=start_date
            )

        if end_date:
            queryset = queryset.filter(
                usage_date__lte=end_date
            )

        return queryset

    @action(detail=False, methods=["get"])
    def summary(self, request):

        queryset = self.get_queryset()

        totals = queryset.aggregate(
            **aggregate_fields(),
            record_count=Count("id"),
            service_count=Count(
                "service_name", distinct=True
            ),
            start_date=Min("usage_date"),
            end_date=Max("usage_date"),
        )

        kpis = add_rates(totals)

        daily_trends = list(
            queryset.order_by()
            .values("usage_date")
            .annotate(**aggregate_fields())
            .order_by("usage_date")
        )

        for day in daily_trends:
            add_rates(day)

        services = list(
            queryset.order_by()
            .values("service_name")
            .annotate(**aggregate_fields())
            .order_by("service_name")
        )

        for service in services:
            add_rates(service)

        active_services = [
            item for item in services
            if item["total_requests"] > 0
        ]

        active_services.sort(
            key=lambda item: item["failure_rate"],
            reverse=True
        )

        insights = []

        if not kpis["record_count"]:
            insights.append({
                "severity": "info",
                "title": "No matching records",
                "message": (
                    "Adjust the filters to view service data."
                ),
                "recommendation": (
                    "Try a wider date range or another service."
                ),
            })

        elif not active_services:
            insights.append({
                "severity": "info",
                "title": "No request activity",
                "message": (
                    "Records exist, but no requests were recorded."
                ),
                "recommendation": (
                    "Verify monitoring and data collection."
                ),
            })

        else:
            highest_risk = active_services[0]

            highest_volume = max(
                active_services,
                key=lambda item: item["total_requests"]
            )

            highest_failures = max(
                active_services,
                key=lambda item: item["failed_requests"]
            )

            best_service = min(
                active_services,
                key=lambda item: item["failure_rate"]
            )

            risk_rate = highest_risk["failure_rate"]

            insights.append({
                "severity": (
                    "warning"
                    if risk_rate >= FAILURE_WARNING_THRESHOLD
                    else "info"
                ),
                "title": "Highest failure rate",
                "message": (
                    f"{highest_risk['service_name']} has a "
                    f"{risk_rate:.2f}% failure rate."
                ),
                "recommendation": (
                    "Review error logs and investigate "
                    "recurring failure patterns."
                ),
            })

            insights.append({
                "severity": "info",
                "title": "Highest request volume",
                "message": (
                    f"{highest_volume['service_name']} handled "
                    f"{highest_volume['total_requests']:,} requests."
                ),
                "recommendation": (
                    "Monitor capacity and resource utilization."
                ),
            })

            insights.append({
                "severity": (
                    "warning"
                    if highest_failures["failed_requests"] > 0
                    else "success"
                ),
                "title": "Largest failure impact",
                "message": (
                    f"{highest_failures['service_name']} recorded "
                    f"{highest_failures['failed_requests']:,} "
                    "failed requests."
                ),
                "recommendation": (
                    "Prioritize investigation according "
                    "to operational impact."
                ),
            })

            insights.append({
                "severity": "success",
                "title": "Lowest failure rate",
                "message": (
                    f"{best_service['service_name']} achieved "
                    f"{best_service['success_rate']:.2f}% "
                    "request success."
                ),
                "recommendation": (
                    "Review its reliability practices for "
                    "potential improvements across services."
                ),
            })

            active_days = [
                day for day in daily_trends
                if day["total_requests"] > 0
            ]

            if active_days:
                worst_day = max(
                    active_days,
                    key=lambda day: day["failure_rate"]
                )

                insights.append({
                    "severity": (
                        "warning"
                        if worst_day["failure_rate"]
                        >= FAILURE_WARNING_THRESHOLD
                        else "info"
                    ),
                    "title": "Peak daily failure rate",
                    "message": (
                        f"{worst_day['usage_date']}: "
                        f"{worst_day['failure_rate']:.2f}% failures."
                    ),
                    "recommendation": (
                        "Compare incidents, deployments and "
                        "traffic patterns on this date."
                    ),
                })

        available_services = list(
            ServiceUsage.objects
            .order_by("service_name")
            .values_list("service_name", flat=True)
            .distinct()
        )

        date_range = ServiceUsage.objects.aggregate(
            start_date=Min("usage_date"),
            end_date=Max("usage_date"),
        )

        return Response({
            "kpis": kpis,
            "daily_trends": daily_trends,
            "services": services,
            "insights": insights,
            "available_services": available_services,
            "date_range": date_range,
            "failure_warning_threshold": (
                FAILURE_WARNING_THRESHOLD
            ),
        })