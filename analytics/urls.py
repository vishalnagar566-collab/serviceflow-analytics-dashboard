from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import ServiceUsageViewSet, dashboard

router = DefaultRouter()
router.register('usage', ServiceUsageViewSet)

urlpatterns = [
    path('', dashboard, name='dashboard'),
    path('api/', include(router.urls)),
]