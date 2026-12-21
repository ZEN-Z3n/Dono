FROM python:3.13-slim
WORKDIR /app
RUN pip install --no-cache-dir 'gunicorn>=23,<27' && useradd --create-home dono && mkdir /data && chown dono:dono /data
COPY Dono.html ranking.py world.py /app/
ENV DONO_RANK_DB=/data/dono-rank.sqlite3
USER dono
VOLUME ["/data"]
EXPOSE 8080
CMD ["gunicorn","--workers","1","--threads","4","--bind","0.0.0.0:8080","world:application"]
