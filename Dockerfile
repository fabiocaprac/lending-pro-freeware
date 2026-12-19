FROM python:3.11-slim-bookworm

WORKDIR /app

COPY requirements-instance.txt .
RUN pip install --no-cache-dir -r requirements-instance.txt

COPY app_config.py api.py backup.py collection_whatsapp.py reconciliation.py currency_utils.py database.py excel_export.py loan_engine.py logger.py pdf_generator.py instance_server.py ./
COPY web/ web/

ENV PH_LENDING_DATA_DIR=/data
ENV PH_LENDING_BIND=0.0.0.0
ENV PH_LENDING_PORT=34001

EXPOSE 34001
VOLUME ["/data"]

CMD ["python3", "instance_server.py"]
