from django.db import models
from django.conf import settings

# if using django-pgvector package:
# from django_pgvector.fields import VectorField


class Document(models.Model):
    file = models.FileField(upload_to='documents/')
    title = models.CharField(max_length=255, blank=True)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title or str(self.file)


class Embedding(models.Model):
    document = models.ForeignKey(Document, on_delete=models.CASCADE, related_name='embeddings')
    # vector = VectorField(dimensions=768)  # example dims
    vector = models.BinaryField()  # placeholder; replace with VectorField when package installed
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            # models.Index(fields=['vector'], name='vector_idx'),
        ]

    def __str__(self):
        return f"Embedding for {self.document}"