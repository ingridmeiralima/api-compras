"""Gera a planilha XLSX do teste de JSON Schema a partir de resultados.json e observacoes.md.

Uso: python testes-json-schema/gerar-planilha.py [resultados.json] [observacoes.md] [saida.xlsx]
"""
import json
import re
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

RESULTADOS = Path(sys.argv[1] if len(sys.argv) > 1 else "testes-json-schema/resultados.json")
OBSERVACOES = Path(sys.argv[2] if len(sys.argv) > 2 else "testes-json-schema/observacoes.md")
SAIDA = Path(sys.argv[3] if len(sys.argv) > 3 else "relatorios/relatorio-json-schema.xlsx")
LIMITE_CELULA = 32000  # o Excel aceita até 32.767 caracteres por célula

dados = json.loads(RESULTADOS.read_text(encoding="utf-8"))
meta, resultados = dados["meta"], dados["results"]

CAB = Font(bold=True, color="FFFFFF")
CAB_FILL = PatternFill("solid", fgColor="1F4E78")
FILL = {
    "Conforme": PatternFill("solid", fgColor="C6EFCE"),
    "Não conforme": PatternFill("solid", fgColor="FFC7CE"),
    "Não executado": PatternFill("solid", fgColor="FFEB9C"),
}
QUEBRA = Alignment(wrap_text=True, vertical="top")


def situacao(t):
    if not t.get("executed"):
        return "Não executado"
    return "Conforme" if t.get("passed") else "Não conforme"


def mascarar(req):
    req = json.loads(json.dumps(req or {}))
    auth = (req.get("headers") or {}).get("Authorization")
    if auth and len(auth) > 30:
        req["headers"]["Authorization"] = auth[:20] + "…"
    return req


def texto(obj):
    if obj is None:
        return "(sem corpo)"
    s = obj if isinstance(obj, str) else json.dumps(obj, ensure_ascii=False, indent=2)
    return s if len(s) <= LIMITE_CELULA else s[:LIMITE_CELULA] + "\n… (truncado)"


def cabecalho(ws, colunas, larguras):
    ws.append(colunas)
    for i, c in enumerate(ws[ws.max_row], start=1):
        c.font, c.fill, c.alignment = CAB, CAB_FILL, Alignment(vertical="center", wrap_text=True)
        ws.column_dimensions[get_column_letter(i)].width = larguras[i - 1]
    ws.freeze_panes = f"A{ws.max_row + 1}"


wb = Workbook()

# Resumo
ws = wb.active
ws.title = "Resumo"
cont = {k: sum(1 for t in resultados if situacao(t) == k) for k in FILL}
linhas = [
    ("API", f'{meta.get("apiTitle")} {meta.get("apiVersion", "")}'.strip()),
    ("Funcionalidade", meta.get("funcionalidade")),
    ("Swagger", meta.get("swagger")),
    ("URL", meta.get("url")),
    ("Dados no banco", meta.get("dadosBanco")),
    ("Arquivo de dados de teste", meta.get("arquivoDadosTeste")),
    ("Executado em", meta.get("executadoEm")),
    ("", ""),
    ("Total de combinações", len(resultados)),
    ("Executadas", cont["Conforme"] + cont["Não conforme"]),
    ("Conformes", cont["Conforme"]),
    ("Não conformes", cont["Não conforme"]),
    ("Não executadas", cont["Não executado"]),
]
for k, v in linhas:
    ws.append([k, v])
    ws.cell(row=ws.max_row, column=1).font = Font(bold=True)
ws.column_dimensions["A"].width = 28
ws.column_dimensions["B"].width = 60

# Matriz
ws = wb.create_sheet("Matriz")
cabecalho(ws, ["ID", "Título", "Operação", "Status esperado", "Status recebido", "Situação", "Erros / motivo"],
          [7, 45, 26, 10, 10, 15, 70])
for t in resultados:
    erros = "; ".join(t.get("errors") or []) or t.get("reason") or ""
    ws.append([t["id"], t["title"], t["operation"], t["expectedStatus"], t.get("receivedStatus"), situacao(t), erros])
    ws.cell(row=ws.max_row, column=6).fill = FILL[situacao(t)]
ws.auto_filter.ref = ws.dimensions

# Detalhes: os quatro itens por teste
ws = wb.create_sheet("Detalhes")
cabecalho(ws, ["ID", "Operação", "1) Requisição enviada", "2) JSON Schema esperado", "3) JSON recebido", "4) Possíveis erros"],
          [7, 24, 55, 60, 60, 45])
for t in resultados:
    erros = list(t.get("errors") or []) + list(t.get("notes") or [])
    if not t.get("executed"):
        erros = [f'Não executado: {t.get("reason", "")}']
    ws.append([
        t["id"], t["operation"],
        texto(mascarar(t.get("request"))) if t.get("executed") else "(não enviada)",
        texto(t.get("expectedSchema")),
        texto(t.get("response")) if t.get("executed") else "(não executado)",
        "\n".join(erros) or "Nenhum",
    ])
    for c in ws[ws.max_row]:
        c.alignment = QUEBRA
    ws.cell(row=ws.max_row, column=1).fill = FILL[situacao(t)]

# Observações
ws = wb.create_sheet("Observações")
cabecalho(ws, ["Seção", "Observação"], [38, 130])
secao = ""
if OBSERVACOES.exists():
    for linha in OBSERVACOES.read_text(encoding="utf-8").splitlines():
        if linha.startswith("#"):
            secao = linha.lstrip("# ").strip()
        elif re.match(r"^\s*- ", linha):
            nivel = "    " if linha.startswith("  ") else ""
            ws.append([secao, nivel + re.sub(r"[*`]", "", linha.strip()[2:])])
            ws.cell(row=ws.max_row, column=2).alignment = QUEBRA

SAIDA.parent.mkdir(parents=True, exist_ok=True)
wb.save(SAIDA)
print(f"Planilha gerada em {SAIDA}")
