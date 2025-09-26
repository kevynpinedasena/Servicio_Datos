// This file contains the JavaScript code that handles the client-side logic for the visual client.
// It includes functions to interact with the API, manage user input, and update the UI dynamically.

document.addEventListener("DOMContentLoaded", function() {
    const form = document.getElementById("dataForm");
    const resultDiv = document.getElementById("result");
    const loaderDiv = document.getElementById("loader");
    const modal = document.getElementById("resultModal");
    const modalMessage = document.getElementById("modalMessage");
    const closeModalBtn = document.getElementById("closeModal");

    // Oculta el resultado al inicio
    resultDiv.style.display = "none";

    // Utilidad para mostrar/ocultar errores debajo de los inputs
    function showInputErrors() {
        requiredFields.forEach(input => {
            // Elimina error previo si existe
            let errorDiv = input.parentNode.querySelector('.input-error');
            if (errorDiv) errorDiv.remove();

            if (input.value.trim() === "") {
                errorDiv = document.createElement('div');
                errorDiv.className = 'input-error';
                errorDiv.textContent = 'Este campo es obligatorio';
                input.parentNode.insertBefore(errorDiv, input.nextSibling);
            }
        });
    }

    function clearInputErrors() {
        document.querySelectorAll('.input-error').forEach(div => div.remove());
    }

    function showModal(message, isSuccess) {
        modalMessage.innerHTML = message;
        modalMessage.className = isSuccess === undefined ? "" : (isSuccess ? "modal-success" : "modal-error");
        modal.style.display = "block";
        // Oculta el botón de cerrar si es loading
        closeModalBtn.style.display = (isSuccess === undefined) ? "none" : "inline";
    }

    closeModalBtn.onclick = function() {
        modal.style.display = "none";
    };
    window.onclick = function(event) {
        if (event.target === modal) {
            modal.style.display = "none";
        }
    };

    form.addEventListener("submit", async function(event) {
        event.preventDefault();
        resultDiv.style.display = "none";
        resultDiv.className = "";

        clearInputErrors();

        // Mostrar loader en el modal
        showModal(
            `<span class="loader-spinner"></span><span style="margin-left:10px;">Cargando...</span>`,
            undefined // isSuccess undefined para indicar loading
        );
        submitBtn.disabled = true;

        // Si quieres que los campos sean fijos, ponlos aquí:
        const fieldsQuery = document.getElementById("fieldsQuery").value.split(",").map(f => f.trim());
        const fieldsInsert = document.getElementById("fieldsInsert").value.split(",").map(f => f.trim());
        const driver = "ODBC Driver 17 for SQL Server";

        const origen = {
            server: document.getElementById("origenServer").value,
            database: document.getElementById("origenDatabase").value,
            username: document.getElementById("origenUsername").value,
            password: document.getElementById("origenPassword").value,
            driver: driver
        };

        const destino = {
            server: document.getElementById("destinoServer").value,
            database: document.getElementById("destinoDatabase").value,
            username: document.getElementById("destinoUsername").value,
            password: document.getElementById("destinoPassword").value,
            driver: driver
        };

        const query = document.getElementById("query").value;
        const destTable = document.getElementById("destTable").value;

        // Validación básica
        if (!origen.server || !origen.database || !origen.username || !origen.password ||
            !destino.server || !destino.database || !destino.username || !destino.password ||
            !query || !destTable) {
            modal.style.display = "none";
            showInputErrors();
            showModal("Por favor, completa todos los campos obligatorios.", false);
            submitBtn.disabled = false;
            return;
        }

        const insertRequest = {
            origen: origen,
            destino: destino,
            query: query,
            dest_table: destTable,
            fields_query: fieldsQuery,
            fields_insert: fieldsInsert
        };

        try {
            const response = await fetch("http://localhost:8000/Api/InserData", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(insertRequest)
            });

            const result = await response.json();

            if (response.ok && result.status === 200) {
                showModal(result.descripcion, true);
            } else {
                showModal(result.descripcion + (result.error ? " (" + result.error + ")" : ""), false);
            }
        } catch (error) {
            showModal("Error de conexión: " + error.message, false);
        } finally {
            submitBtn.textContent = "Insert Data";
            checkFormValidity();
        }
    });

    const submitBtn = form.querySelector('button[type="submit"]');
    const requiredFields = [
        "origenServer", "origenDatabase", "origenUsername", "origenPassword",
        "destinoServer", "destinoDatabase", "destinoUsername", "destinoPassword",
        "query", "destTable"
    ].map(id => document.getElementById(id));

    function checkFormValidity() {
        const allFilled = requiredFields.every(input => input.value.trim() !== "");
        submitBtn.disabled = !allFilled;
    }

    requiredFields.forEach(input => {
        input.addEventListener("input", checkFormValidity);
    });

    // Inicializa el estado del botón al cargar
    checkFormValidity();
});