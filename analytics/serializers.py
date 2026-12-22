from rest_framework import serializers
from .models import ServiceUsage


class ServiceUsageSerializer(serializers.ModelSerializer):

    class Meta:
        model = ServiceUsage
        fields = "__all__"

    def validate(self, attrs):
        instance = self.instance

        def value(field):
            return attrs.get(
                field,
                getattr(instance, field, 0)
            )

        total = value("total_requests")
        successful = value("successful_requests")
        failed = value("failed_requests")

        for field in (
            "total_requests",
            "successful_requests",
            "failed_requests"
        ):
            if value(field) < 0:
                raise serializers.ValidationError({
                    field: "Request count cannot be negative."
                })

        if successful + failed != total:
            raise serializers.ValidationError({
                "total_requests": (
                    "Total requests must equal successful "
                    "requests plus failed requests."
                )
            })

        return attrs


class UsageFilterSerializer(serializers.Serializer):

    service = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=100
    )

    search = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=100
    )

    start_date = serializers.DateField(required=False)
    end_date = serializers.DateField(required=False)

    def validate(self, attrs):
        start = attrs.get("start_date")
        end = attrs.get("end_date")

        if start and end and start > end:
            raise serializers.ValidationError({
                "end_date": (
                    "End date must be on or after start date."
                )
            })

        return attrs