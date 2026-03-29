from django.shortcuts import render
from rest_framework import viewsets

from documents.models import Document, Embedding
from documents.serializers import DocumentSerializer, EmbeddingSerializer

# Create your views here.
class DocumentViewSet(viewsets.ModelViewSet):
    queryset = Document.objects.all()
    serializer_class = DocumentSerializer

class EmbeddingViewSet(viewsets.ModelViewSet):
    queryset = Embedding.objects.all()
    serializer_class = EmbeddingSerializer