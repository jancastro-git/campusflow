// CampusFlow – sivujen toiminnallisuus
// Kiinnostaa-merkinnät tallennetaan selaimen localStorageen,
// jotta ne säilyvät sivulta toiselle siirryttäessä ja sivun päivityksen jälkeen.

const TALLENNUSAVAIN = "campusflow-kiinnostaa";
const VIIKONPAIVAT = ["Su", "Ma", "Ti", "Ke", "To", "Pe", "La"];

// ---------- Merkintöjen tallennus ----------

function haeMerkityt() {
    try {
        const tallennettu = localStorage.getItem(TALLENNUSAVAIN);
        return tallennettu ? JSON.parse(tallennettu) : [];
    } catch (virhe) {
        return [];
    }
}

function tallennaMerkityt(merkityt) {
    try {
        localStorage.setItem(TALLENNUSAVAIN, JSON.stringify(merkityt));
    } catch (virhe) {
        // Jos selain estää tallennuksen, merkintä toimii vain tämän sivun ajan.
    }
}

function onMerkitty(id) {
    return haeMerkityt().includes(id);
}

function vaihdaMerkinta(id) {
    let merkityt = haeMerkityt();
    if (merkityt.includes(id)) {
        merkityt = merkityt.filter(function (merkitty) {
            return merkitty !== id;
        });
    } else {
        merkityt.push(id);
    }
    tallennaMerkityt(merkityt);
}

// ---------- Apufunktiot ----------

function suojaa(teksti) {
    return String(teksti)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function muotoilePaiva(tapahtuma, vuosiMukaan) {
    const osat = tapahtuma.paiva.split("-");
    const paiva = new Date(Number(osat[0]), Number(osat[1]) - 1, Number(osat[2]));
    let teksti = VIIKONPAIVAT[paiva.getDay()] + " " + paiva.getDate() + "." + (paiva.getMonth() + 1) + ".";
    if (vuosiMukaan) {
        teksti = teksti + paiva.getFullYear();
    }
    return teksti;
}

function jarjestetyt() {
    return tapahtumat.slice().sort(function (a, b) {
        return (a.paiva + a.alku).localeCompare(b.paiva + b.alku);
    });
}

function etsiTapahtuma(id) {
    return tapahtumat.find(function (tapahtuma) {
        return tapahtuma.id === id;
    });
}

// ---------- Tapahtumakortti (syöte ja omat tapahtumat) ----------

function luoKortti(tapahtuma) {
    let merkit = "";
    if (tapahtuma.tutor) {
        merkit = merkit + '<span class="badge badge-alone">✓ Sopii yksin tuleville</span>';
    }
    if (onMerkitty(tapahtuma.id)) {
        merkit = merkit + '<span class="badge badge-interest">★ Kiinnostaa</span>';
    }

    return '<li><article class="event-card">' +
        '<div class="card-top">' +
        '<span class="tag">' + suojaa(tapahtuma.kategoria) + '</span>' +
        '<span class="organizer">' + suojaa(tapahtuma.jarjestaja) + '</span>' +
        '</div>' +
        '<h3><a href="tapahtuma.html?id=' + encodeURIComponent(tapahtuma.id) + '">' + suojaa(tapahtuma.nimi) + '</a></h3>' +
        '<p class="meta"><time datetime="' + tapahtuma.paiva + 'T' + tapahtuma.alku.replace(".", ":") + '">' +
        muotoilePaiva(tapahtuma, false) + ' klo ' + tapahtuma.alku + '</time> · ' + suojaa(tapahtuma.paikka) + '</p>' +
        (merkit ? '<div class="badges">' + merkit + '</div>' : '') +
        '</article></li>';
}

// ---------- Sivu: Syöte ----------

function naytaSyote() {
    const lista = document.getElementById("event-list");
    let html = "";
    jarjestetyt().forEach(function (tapahtuma) {
        html = html + luoKortti(tapahtuma);
    });
    lista.innerHTML = html;
}

// ---------- Sivu: Tapahtuman tiedot ----------

function naytaTiedot() {
    const alue = document.getElementById("event-details");
    const id = new URLSearchParams(window.location.search).get("id");
    const tapahtuma = etsiTapahtuma(id);

    if (!tapahtuma) {
        alue.innerHTML = '<h1>Tapahtumaa ei löytynyt</h1>' +
            '<p>Tapahtuma on ehkä poistettu, tai linkki on virheellinen.</p>' +
            '<p><a href="index.html">Palaa tapahtumasyötteeseen</a></p>';
        return;
    }

    document.title = tapahtuma.nimi + " | CampusFlow";

    let tutorLaatikko = "";
    if (tapahtuma.tutor) {
        tutorLaatikko = '<section class="alone-box" aria-labelledby="alone-heading">' +
            '<h2 id="alone-heading">✓ Sopii yksin tuleville</h2>' +
            '<p><strong>Vastassa: ' + suojaa(tapahtuma.tutor) + '</strong></p>' +
            '<p>' + suojaa(tapahtuma.tutorTeksti) + '</p>' +
            '</section>';
    }

    alue.innerHTML = '<span class="tag">' + suojaa(tapahtuma.kategoria) + '</span>' +
        '<h1>' + suojaa(tapahtuma.nimi) + '</h1>' +
        '<dl class="details-list">' +
        '<dt>Aika</dt><dd><time datetime="' + tapahtuma.paiva + '">' + muotoilePaiva(tapahtuma, true) + '</time> klo ' +
        tapahtuma.alku + '–' + tapahtuma.loppu + '</dd>' +
        '<dt>Paikka</dt><dd>' + suojaa(tapahtuma.paikka) + '</dd>' +
        '<dt>Järjestäjä</dt><dd>' + suojaa(tapahtuma.jarjestaja) + '</dd>' +
        '</dl>' +
        '<p>' + suojaa(tapahtuma.kuvaus) + '</p>' +
        tutorLaatikko +
        '<p class="interest-count" id="interest-count"></p>' +
        '<button type="button" class="button" id="interest-button"></button>' +
        '<p class="status" id="status" role="status" aria-live="polite"></p>';

    const painike = document.getElementById("interest-button");
    paivitaPainike(tapahtuma, false);

    painike.addEventListener("click", function () {
        vaihdaMerkinta(tapahtuma.id);
        paivitaPainike(tapahtuma, true);
    });
}

function paivitaPainike(tapahtuma, kerroMuutos) {
    const painike = document.getElementById("interest-button");
    const maara = document.getElementById("interest-count");
    const tila = document.getElementById("status");
    const merkitty = onMerkitty(tapahtuma.id);

    painike.setAttribute("aria-pressed", merkitty ? "true" : "false");
    painike.textContent = merkitty ? "✓ Kiinnostaa – peru merkintä" : "☆ Kiinnostaa";

    const kiinnostuneita = tapahtuma.kiinnostuneita + (merkitty ? 1 : 0);
    maara.textContent = kiinnostuneita + " kiinnostunutta";

    if (kerroMuutos) {
        tila.innerHTML = merkitty
            ? 'Merkitty kiinnostavaksi. Löydät tapahtuman <a href="omat.html">Omat tapahtumat</a> -sivulta.'
            : "Merkintä peruttu.";
    }
}

// ---------- Sivu: Omat tapahtumat ----------

function naytaOmat() {
    const lista = document.getElementById("own-list");
    const tyhja = document.getElementById("empty-state");
    const merkityt = jarjestetyt().filter(function (tapahtuma) {
        return onMerkitty(tapahtuma.id);
    });

    if (merkityt.length === 0) {
        lista.hidden = true;
        tyhja.hidden = false;
        return;
    }

    let html = "";
    merkityt.forEach(function (tapahtuma) {
        html = html + luoKortti(tapahtuma);
    });
    lista.innerHTML = html;
    lista.hidden = false;
    tyhja.hidden = true;
}

// ---------- Käynnistys ----------

document.addEventListener("DOMContentLoaded", function () {
    const sivu = document.body.dataset.page;
    if (sivu === "syote") {
        naytaSyote();
    } else if (sivu === "tiedot") {
        naytaTiedot();
    } else if (sivu === "omat") {
        naytaOmat();
    }
});
