const camera = document.querySelector("#camera");
const canvas = document.querySelector("#canvas");
const btnFoto = document.querySelector("#btnFoto");
const btnReiniciar = document.querySelector("#btnReiniciar");
const instrucao = document.querySelector("#instrucao");
const status = document.querySelector("#status");
const meuNow = document.querySelector("#meuNow");
const fotoPrincipal = document.querySelector("#fotoPrincipal");
const fotoSecundaria = document.querySelector("#fotoSecundaria");
const localizacao = document.querySelector("#localizacao");
const bloqueado = document.querySelector("#bloqueado");
const feed = document.querySelector("#feed");
const dados = {
    etapa: 1,
    stream: null,
    ambiente: "",
    selfie: "",
    mapa: null
};
async function iniciarCamera(tipo) {
    if (dados.stream) {
        dados.stream.getTracks().forEach(track => track.stop());
    }
    try {
        dados.stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: tipo }
        });
        camera.srcObject = dados.stream;
    } catch (erro) {
        status.textContent = "Erro ao abrir a câmera";
    }
}
function tirarFoto() {
const largura = 640;
const altura = camera.videoHeight * (largura / camera.videoWidth);
    canvas.width = largura;
    canvas.height = altura;
const ctx = canvas.getContext("2d");
    ctx.drawImage(camera, 0, 0, largura, altura);
    return canvas.toDataURL("image/jpeg", 0.65);
}
btnFoto.addEventListener("click", function() {
    if (dados.etapa === 1) {
        dados.ambiente = tirarFoto();
        dados.etapa = 2;
        instrucao.textContent = "Agora tire uma selfie";
        btnFoto.textContent = "Tirar selfie";
        iniciarCamera("user");
    } else {
        dados.selfie = tirarFoto();
        dados.stream.getTracks().forEach(track => track.stop());
        camera.style.display = "none";
        btnFoto.style.display = "none";
        fotoPrincipal.src = dados.ambiente;
        fotoSecundaria.src = dados.selfie;
        meuNow.classList.remove("escondido");
        instrucao.textContent = "Now publicado!";
        buscarLocal();
    }
});
function iniciarMapa(lat, long) {
    if (dados.mapa) {
        dados.mapa.remove();
    }
    dados.mapa = L.map("map").setView([lat, long], 16);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(dados.mapa);
    L.marker([lat, long]).addTo(dados.mapa);
}
function buscarLocal() {
    navigator.geolocation.getCurrentPosition(
        async function(posicao) {
            const lat = posicao.coords.latitude;
            const long = posicao.coords.longitude;
            const latFix = lat.toFixed(5);
            const longFix = long.toFixed(5);
            try {
            const url = "https://nominatim.openstreetmap.org/reverse" + "?format=jsonv2&lat=" + lat + "&lon=" + long;
            const resposta = await fetch(url);
            const resultado = await resposta.json();
            const endereco = resultado.address;
            const cidade = endereco.city || endereco.town || endereco.municipality || "Local atual";
                localizacao.textContent = "📍 " + cidade + " | " + latFix + ", " + longFix;
            } catch (erro) {
                localizacao.textContent = "📍 " + latFix + ", " + longFix;
            }
            iniciarMapa(lat, long);
            salvarNow(
                dados.ambiente,
                dados.selfie,
                localizacao.textContent,
                lat,
                long,
                "Você"
            );
        },
        function() {
            localizacao.textContent = "Erro ao obter localização";
        }
    );
}
function salvarNow(ambiente, selfie, local, lat, long, usuario) {
const nows = JSON.parse(localStorage.getItem("nows")) || [];
const novoNow = {
        ambiente: ambiente,
        selfie: selfie,
        local: local,
        lat: lat,
        long: long,
        usuario: usuario,
        horario: Date.now()
    };
    nows.unshift(novoNow);
    try {
        localStorage.setItem("nows", JSON.stringify(nows));
    } catch (erro) {
        alert("O armazenamento está cheio. Apague alguns Nows.");
    }
    mostrarFeed();
}
function mostrarFeed() {
const limite = 24 * 60 * 60 * 1000;
const nows = JSON.parse(localStorage.getItem("nows")) || [];
const validos = nows.filter(function(now) {
        return Date.now() - now.horario < limite;
    });
    localStorage.setItem("nows", JSON.stringify(validos));
    feed.innerHTML = "";
    if (validos.length === 0) {
        bloqueado.classList.remove("escondido");
        feed.classList.add("escondido");
        return;
    }
    bloqueado.classList.add("escondido");
    feed.classList.remove("escondido");
    validos.forEach(function(now, indice) {
    const card = document.createElement("div");
        card.className = "now-card";
        card.innerHTML = `<div class="fotos">
                <img class="foto-principal" src="${now.ambiente}" draggable="true">
                <img class="foto-secundaria" src="${now.selfie}" draggable="true">
            </div>
            <div class="info-now">
                <strong>${now.usuario}</strong>
                <p>${now.local}</p>
                <small>
                    ${tempoPostagem(now.horario)}
                </small>
                <div
                    id="mapaFeed${indice}"
                    class="mapa-feed">
                </div>
            </div>`;
        feed.appendChild(card);
        criarMapaFeed(
            "mapaFeed" + indice,
            now.lat,
            now.long
        );
        ativarDrag(card);
    });
}
function criarMapaFeed(id, lat, long) {
const mapa = L.map(id).setView([lat, long], 16);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(mapa);
    L.marker([lat, long]).addTo(mapa);
}
function tempoPostagem(horario) {
    const minutos = Math.floor((Date.now() - horario) / 60000);
    if (minutos < 1) return "Agora";
    if (minutos < 60) {
        return "Há " + minutos + " minutos";
    }
    const horas = Math.floor(minutos / 60);
    return horas === 1
        ? "Há 1 hora"
        : "Há " + horas + " horas";
}
function ativarDrag(card) {
const principal = card.querySelector(".foto-principal");
const secundaria = card.querySelector(".foto-secundaria");
    principal.addEventListener("dragstart", function(e) {
        e.dataTransfer.setData("foto", "principal");
    });
    secundaria.addEventListener("dragstart", function(e) {
        e.dataTransfer.setData("foto", "secundaria");
    });
    principal.addEventListener("dragover", e => e.preventDefault());
    secundaria.addEventListener("dragover", e => e.preventDefault());
    principal.addEventListener("drop", function(e) {
        e.preventDefault();
        if (e.dataTransfer.getData("foto") === "secundaria") {
            trocar(principal, secundaria);
        }
    });
    secundaria.addEventListener("drop", function(e) {
        e.preventDefault();
        if (e.dataTransfer.getData("foto") === "principal") {
            trocar(principal, secundaria);
        }
    });
}
function trocar(principal, secundaria) {
const foto = principal.src;
    principal.src = secundaria.src;
    secundaria.src = foto;
}
btnReiniciar.addEventListener("click", function() {
    dados.etapa = 1;
    dados.ambiente = "";
    dados.selfie = "";
    meuNow.classList.add("escondido");
    camera.style.display = "block";
    btnFoto.style.display = "inline-block";
    btnFoto.textContent = "Tirar foto do ambiente";
    instrucao.textContent = "Primeiro, tire uma foto do ambiente";
    iniciarCamera("environment");
});
mostrarFeed();
iniciarCamera("environment");