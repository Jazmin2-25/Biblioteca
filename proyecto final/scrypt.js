const SUPABASE_URL =
"https://yagacsbiobvqkpenokwt.supabase.co";

const SUPABASE_KEY =
"TU_ANON_KEY";

const supabase =
window.supabase.createClient(
SUPABASE_URL,
SUPABASE_KEY
);

let libros = [];

async function verificarSesion() {

    const {
        data: { session }
    } = await supabase.auth.getSession();

    if (session) {
        mostrarApp();
    }
}

verificarSesion();

function mensaje(texto, color = "red") {

    const p =
    document.getElementById("mensaje");

    p.textContent = texto;
    p.style.color = color;
}

async function registrar() {

    const email =
    document.getElementById("email").value;

    const password =
    document.getElementById("password").value;

    const { error } =
    await supabase.auth.signUp({
        email,
        password
    });

    if (error) {
        mensaje(error.message);
        return;
    }

    mensaje(
        "Usuario registrado correctamente",
        "green"
    );
}

async function login() {

    const email =
    document.getElementById("email").value;

    const password =
    document.getElementById("password").value;

    const { error } =
    await supabase.auth
    .signInWithPassword({
        email,
        password
    });

    if (error) {
        mensaje(error.message);
        return;
    }

    mostrarApp();
}

async function logout() {

    await supabase.auth.signOut();

    location.reload();
}

function mostrarApp() {

    document.getElementById(
        "loginContainer"
    ).style.display = "none";

    document.getElementById(
        "app"
    ).style.display = "block";

    cargarLibros();
    cargarPrestamos();
}

async function cargarLibros() {

    const { data, error } =
    await supabase
    .from("libros")
    .select("*")
    .order("id");

    if (error) {
        console.error(error);
        return;
    }

    libros = data;

    mostrarLibros();
    llenarSelect();
}

function mostrarLibros(lista = libros) {

    let html = "";

    lista.forEach(libro => {

        html += `
        <tr>
            <td>${libro.id}</td>
            <td>${libro.titulo}</td>
            <td>${libro.autor}</td>
            <td>${libro.fecha_publicacion || ""}</td>
            <td>${libro.disponible ? "Sí" : "No"}</td>

            <td>

            <button onclick="editarLibro(${libro.id})">
            Editar
            </button>

            <button onclick="eliminarLibro(${libro.id})">
            Eliminar
            </button>

            </td>

        </tr>
        `;
    });

    document
    .getElementById("tablaLibros")
    .innerHTML = html;
}

document
.getElementById("formLibro")
.addEventListener(
"submit",
guardarLibro
);

async function guardarLibro(e) {

    e.preventDefault();

    const id =
    document.getElementById("idLibro").value;

    const titulo =
    document.getElementById("titulo").value.trim();

    const autor =
    document.getElementById("autor").value.trim();

    const fecha =
    document.getElementById("fecha").value;

    if (!titulo || !autor) {

        alert("Complete todos los campos");

        return;
    }

    const datos = {

        titulo,
        autor,
        fecha_publicacion: fecha

    };

    if (id) {

        await supabase
        .from("libros")
        .update(datos)
        .eq("id", id);

    } else {

        datos.disponible = true;

        await supabase
        .from("libros")
        .insert([datos]);
    }

    document
    .getElementById("formLibro")
    .reset();

    cargarLibros();
}

function editarLibro(id) {

    const libro =
    libros.find(
        l => l.id == id
    );

    document
    .getElementById("idLibro")
    .value = libro.id;

    document
    .getElementById("titulo")
    .value = libro.titulo;

    document
    .getElementById("autor")
    .value = libro.autor;

    document
    .getElementById("fecha")
    .value =
    libro.fecha_publicacion || "";
}

async function eliminarLibro(id) {

    if (!confirm("¿Eliminar libro?")) {
        return;
    }

    await supabase
    .from("libros")
    .delete()
    .eq("id", id);

    cargarLibros();
}

document
.getElementById("buscar")
.addEventListener(
"input",
() => {

    const texto =
    document
    .getElementById("buscar")
    .value
    .toLowerCase();

    const filtrados =
    libros.filter(l =>
        l.titulo.toLowerCase().includes(texto)
        ||
        l.autor.toLowerCase().includes(texto)
    );

    mostrarLibros(filtrados);
});

function llenarSelect() {

    let html = "";

    libros
    .filter(
        libro => libro.disponible
    )
    .forEach(libro => {

        html += `
        <option value="${libro.id}">
            ${libro.titulo}
        </option>
        `;
    });

    document
    .getElementById("libroPrestamo")
    .innerHTML = html;
}

document
.getElementById("formPrestamo")
.addEventListener(
"submit",
registrarPrestamo
);

async function registrarPrestamo(e) {

    e.preventDefault();

    const libro_id =
    document.getElementById(
        "libroPrestamo"
    ).value;

    const usuario =
    document.getElementById(
        "usuarioPrestamo"
    ).value;

    await supabase
    .from("prestamos")
    .insert([{
        libro_id,
        usuario,
        fecha_prestamo:
        new Date()
        .toISOString()
        .split("T")[0],
        estado: "Prestado"
    }]);

    await supabase
    .from("libros")
    .update({
        disponible: false
    })
    .eq("id", libro_id);

    cargarLibros();
    cargarPrestamos();
}

async function cargarPrestamos() {

    const { data } =
    await supabase
    .from("prestamos")
    .select(`
    *,
    libros(titulo)
    `);

    let html = "";

    data.forEach(p => {

        html += `
        <tr>

        <td>${p.id}</td>

        <td>${p.libros.titulo}</td>

        <td>${p.usuario}</td>

        <td>${p.fecha_prestamo}</td>

        <td>${p.estado}</td>

        <td>

        ${
        p.estado === "Prestado"
        ?
        `<button onclick="devolver(${p.id},${p.libro_id})">
            Devolver
        </button>`
        :
        "Devuelto"
        }

        </td>

        </tr>
        `;
    });

    document
    .getElementById("tablaPrestamos")
    .innerHTML = html;
}

async function devolver(
idPrestamo,
idLibro
) {

    await supabase
    .from("prestamos")
    .update({
        estado: "Devuelto",
        fecha_devolucion:
        new Date()
        .toISOString()
        .split("T")[0]
    })
    .eq("id", idPrestamo);

    await supabase
    .from("libros")
    .update({
        disponible: true
    })
    .eq("id", idLibro);

    cargarPrestamos();
    cargarLibros();
}