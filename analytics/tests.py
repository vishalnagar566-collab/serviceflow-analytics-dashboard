from datetime import date

from rest_framework.test import APITestCase

from .models import ServiceUsage


class ServiceUsageAPITests(APITestCase):

    def setUp(self):

        self.url = "/api/usage/"
        self.summary_url = "/api/usage/summary/"

        ServiceUsage.objects.create(
            service_name="Authentication",
            usage_date=date(2026, 12, 1),
            total_requests=1000,
            successful_requests=950,
            failed_requests=50,
        )

        ServiceUsage.objects.create(
            service_name="Payment Gateway",
            usage_date=date(2026, 12, 2),
            total_requests=500,
            successful_requests=400,
            failed_requests=100,
        )

    def get_records(self, response):
        if isinstance(response.data, dict):
            return response.data["results"]

        return response.data

    def test_usage_list(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            len(self.get_records(response)), 2
        )

    def test_service_filter(self):
        response = self.client.get(
            self.url,
            {"service": "Authentication"}
        )

        self.assertEqual(response.status_code, 200)

        records = self.get_records(response)

        self.assertEqual(len(records), 1)
        self.assertEqual(
            records[0]["service_name"],
            "Authentication"
        )

    def test_search_filter(self):
        response = self.client.get(
            self.url,
            {"search": "payment"}
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            len(self.get_records(response)), 1
        )

    def test_date_filter(self):
        response = self.client.get(
            self.url,
            {
                "start_date": "2026-12-02",
                "end_date": "2026-12-02",
            }
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            len(self.get_records(response)), 1
        )

    def test_invalid_date_range(self):
        response = self.client.get(
            self.url,
            {
                "start_date": "2026-12-10",
                "end_date": "2026-12-01",
            }
        )

        self.assertEqual(response.status_code, 400)

    def test_invalid_date_format(self):
        response = self.client.get(
            self.url,
            {"start_date": "invalid-date"}
        )

        self.assertEqual(response.status_code, 400)

    def test_summary_calculations(self):
        response = self.client.get(self.summary_url)

        self.assertEqual(response.status_code, 200)

        kpis = response.data["kpis"]

        self.assertEqual(kpis["total_requests"], 1500)
        self.assertEqual(kpis["successful_requests"], 1350)
        self.assertEqual(kpis["failed_requests"], 150)
        self.assertEqual(kpis["success_rate"], 90.0)
        self.assertEqual(kpis["failure_rate"], 10.0)
        self.assertEqual(kpis["service_count"], 2)

    def test_filtered_summary(self):
        response = self.client.get(
            self.summary_url,
            {"service": "Payment Gateway"}
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["kpis"]["total_requests"], 500
        )
        self.assertEqual(
            response.data["kpis"]["failure_rate"], 20.0
        )

    def test_empty_summary(self):
        response = self.client.get(
            self.summary_url,
            {"service": "Unknown Service"}
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["kpis"]["total_requests"], 0
        )
        self.assertIsNone(
            response.data["kpis"]["success_rate"]
        )
        self.assertEqual(response.data["services"], [])

    def test_daily_trends(self):
        response = self.client.get(self.summary_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            len(response.data["daily_trends"]), 2
        )

    def test_actionable_insights(self):
        response = self.client.get(self.summary_url)

        self.assertEqual(response.status_code, 200)

        insight = response.data["insights"][0]

        self.assertIn("Payment Gateway", insight["message"])
        self.assertEqual(insight["severity"], "warning")

    def test_invalid_request_counts(self):
        response = self.client.post(
            self.url,
            {
                "service_name": "Analytics",
                "usage_date": "2026-12-03",
                "total_requests": 100,
                "successful_requests": 90,
                "failed_requests": 20,
            },
            format="json"
        )

        self.assertEqual(response.status_code, 400)

    def test_negative_request_counts(self):
        response = self.client.post(
            self.url,
            {
                "service_name": "Analytics",
                "usage_date": "2026-12-03",
                "total_requests": 100,
                "successful_requests": 110,
                "failed_requests": -10,
            },
            format="json"
        )

        self.assertEqual(response.status_code, 400)

    def test_valid_record_creation(self):
        response = self.client.post(
            self.url,
            {
                "service_name": "Analytics",
                "usage_date": "2026-12-03",
                "total_requests": 100,
                "successful_requests": 95,
                "failed_requests": 5,
            },
            format="json"
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(ServiceUsage.objects.count(), 3)