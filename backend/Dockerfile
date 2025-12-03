# Usa uma versão leve do Python
FROM python:3.9-slim

# Define a pasta de trabalho dentro do container
WORKDIR /app

# Copia os requisitos e instala
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Comando para rodar o app (em modo desenvolvimento para atualizar sozinho)
CMD ["python", "app.py"]