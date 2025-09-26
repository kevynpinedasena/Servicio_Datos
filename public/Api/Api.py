from fastapi import FastAPI, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List
from fastapi.middleware.cors import CORSMiddleware

import pyodbc

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # O especifica los orígenes permitidos
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ConexionConfig(BaseModel):
    server: str
    database: str
    username: str
    password: str
    driver: str

class InsertRequest(BaseModel):
    origen: ConexionConfig
    destino: ConexionConfig
    query: str
    dest_table: str
    fields_query: List[str]
    fields_insert: List[str]

def get_connection(server, database, username, password, driver):
    return pyodbc.connect(
        f'DRIVER={{{driver}}};'
        f'SERVER={server};'
        f'DATABASE={database};'
        f'UID={username};'
        f'PWD={password}'
    )

@app.post("/Api/InserData", status_code=status.HTTP_200_OK)
async def insert_data(body: InsertRequest):
    try:
        origen = body.origen
        destino = body.destino
        query = body.query
        dest_table = body.dest_table
        fields_query = body.fields_query
        fields_insert = body.fields_insert

        with get_connection(
            origen.server, origen.database, origen.username, origen.password, origen.driver
        ) as conn_origen:
            cursor_origen = conn_origen.cursor()
            cursor_origen.execute(query)
            datos = cursor_origen.fetchall()

        placeholders = ", ".join(["?"] * len(fields_insert))
        insert_query = f"INSERT INTO {dest_table} ({', '.join(fields_insert)}) VALUES ({placeholders})"

        data_to_insert = [
            tuple(getattr(row, campo) for campo in fields_query)
            for row in datos
        ]

        with get_connection(
            destino.server, destino.database, destino.username, destino.password, destino.driver
        ) as conn_destino:
            cursor_destino = conn_destino.cursor()
            cursor_destino.fast_executemany = True  # <-- Esto acelera mucho la inserción masiva
            cursor_destino.executemany(insert_query, data_to_insert)
            conn_destino.commit()

        return JSONResponse(
            status_code=status.HTTP_200_OK,
            content={
                "status": 200,
                "descripcion": f"{len(data_to_insert)} filas insertadas correctamente.",
                "error": None
            }
        )
    except Exception as e:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={
                "status": 400,
                "descripcion": "Ocurrió un error durante la inserción.",
                "error": str(e)
            }
        )
