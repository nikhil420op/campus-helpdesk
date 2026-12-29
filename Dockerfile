FROM frappe/bench@sha256:2daa71bf2c852fbfbc2ca206178877b2fedb2c3b6da3882ef24d4ab0a2d7135d
WORKDIR /home/frappe
ENV CI=1
COPY --chown=frappe:frappe docker/build.sh /tmp/build.sh
RUN bash /tmp/build.sh framework
RUN bash /tmp/build.sh apps
WORKDIR /home/frappe/frappe-bench
RUN bench build
COPY --chown=frappe:frappe frappe/campus_ext apps/campus_ext
RUN uv pip install --python env/bin/python -e apps/campus_ext && printf '%s\n' frappe telephony helpdesk campus_ext > sites/apps.txt
COPY --chown=frappe:frappe docker/start.sh /tmp/start.sh
CMD ["bash", "/tmp/start.sh"]
