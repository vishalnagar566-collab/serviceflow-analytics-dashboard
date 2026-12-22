from django.db import models

class ServiceUsage(models.Model):
    service_name = models.CharField(max_length=100)
    usage_date = models.DateField()
    total_requests = models.IntegerField(default=0)
    successful_requests = models.IntegerField(default=0)
    failed_requests = models.IntegerField(default=0)

    def __str__(self):
        return self.service_name
    