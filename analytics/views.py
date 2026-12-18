from django.shortcuts import render
from rest_framework import viewsets

from .models import ServiceUsage
from .serializers import ServiceUsageSerializer


def dashboard(request):
    return render(request, 'analytics/dashboard.html')


class ServiceUsageViewSet(viewsets.ModelViewSet):
    queryset = ServiceUsage.objects.all().order_by('-usage_date')
    serializer_class = ServiceUsageSerializer