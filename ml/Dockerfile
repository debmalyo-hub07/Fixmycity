# Build from the project root using ml/Dockerfile.dockerignore rules
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY ml/runtime.txt ml/runtime.txt
RUN pip install --no-cache-dir -r ml/runtime.txt
COPY ml/__init__.py ml/data.py ml/service.py ml/
USER 65532:65532
EXPOSE 8123
CMD ["python","-m","uvicorn","ml.service:create_app","--factory","--host","0.0.0.0","--port","8123","--no-access-log"]
