from rest_framework import serializers
from .models import ServiceUsage

class ServiceUsageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceUsage
        fields = '__all__'