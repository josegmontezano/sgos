#!/usr/bin/env python3
"""Configure only SIGST mail secrets; do not echo or send credentials."""
from pathlib import Path
import getpass
import os
import re
import tempfile
import warnings
root=Path(__file__).resolve().parent.parent
path=root / ".env.sigst"
if not path.is_file() or path.is_symlink():
    raise SystemExit("Arquivo .env.sigst exclusivo não encontrado ou inválido. Execute primeiro hostinger/create-env.sh.")
old=path.read_text(encoding="utf-8")
for key in ("SIGST_DB_BOOTSTRAP_PASSWORD", "SIGST_PUBLIC_ORIGIN", "SIGST_JWT_SECRET"):
    if not re.search(r"^"+key+r"=.+$",old,re.M):
        raise SystemExit("Configuração não corresponde ao SIGST.")
user="gestaosigst@gmail.com"
print("Conta de envio SIGST: "+user)
if not re.fullmatch(r"[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+",user) or not re.fullmatch(r"[A-Za-z0-9_.+@-]+",user):
    raise SystemExit("E-mail inválido.")
warnings.simplefilter("error",getpass.GetPassWarning)
password=re.sub(r"\s+","",getpass.getpass("Senha de aplicativo Google (entrada oculta): "))
if not re.fullmatch(r"[A-Za-z0-9]{16}",password):
    raise SystemExit("Senha de aplicativo inválida: informe os 16 caracteres.")
keys={"GOOGLE_SMTP_USER":user,"GOOGLE_APP_PASSWORD":password}
lines=[line for line in old.splitlines() if not any(re.match(r"^\s*(?:export\s+)?"+key+r"\s*=",line) for key in keys)]
lines.extend(key+"="+value for key,value in keys.items())
if not any(re.match(r"^\s*SIGST_MAIL_WORKER_ENABLED\s*=",line) for line in lines):
    lines.append("SIGST_MAIL_WORKER_ENABLED=false")
fd,temp=tempfile.mkstemp(prefix=".env.sigst.",dir=root)
try:
    os.fchmod(fd,0o600)
    with os.fdopen(fd,"w",encoding="utf-8") as handle:
        handle.write("\n".join(lines)+"\n")
        handle.flush()
        os.fsync(handle.fileno())
    os.replace(temp,path)
finally:
    if os.path.exists(temp): os.unlink(temp)
print("Configuração SMTP SIGST salva com permissão 600. Nenhuma credencial foi exibida.")
