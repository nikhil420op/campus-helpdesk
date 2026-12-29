FROM frappe/bench@sha256:2daa71bf2c852fbfbc2ca206178877b2fedb2c3b6da3882ef24d4ab0a2d7135d AS web
WORKDIR /home/frappe
COPY --chown=frappe:frappe frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY --chown=frappe:frappe frontend/ ./
RUN npm run build
FROM python@sha256:460ebf263e489b10d56154d7e3f4380623a3dbbb28c1c71d49a0a9766864801d
WORKDIR /app
COPY --from=web /home/frappe/dist frontend/dist
COPY backend/server.py backend/
USER 65534:65534
CMD ["python", "-B", "-u", "backend/server.py"]
