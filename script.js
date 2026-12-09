const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzzcZw7lORLUgaNX4G7AIZK6TMtKtIJP4r-pwlDayx_IIvA514BRLhgyFmFRPkHc_tiiA/exec";

let guestsData = [];

document.addEventListener("DOMContentLoaded", () => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');

    if (!token) {
    showError("Geen geldige uitnodigingslink gevonden. Controleer de URL of neem contact op met de ceremoniemeester.");
    return;
    }

    fetchGuests(token);
});

function showView(viewId) {
    document.getElementById('loader').style.display = 'none';
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
}

function showError(msg) {
    document.getElementById('loader').style.display = 'none';
    document.getElementById('error-message').innerText = msg;
    showView('error-view');
}

function fetchGuests(token) {
    fetch(`${SCRIPT_URL}?token=${encodeURIComponent(token)}`)
    .then(response => response.json())
    .then(data => {
        if (data.status === "success") {
        guestsData = data.guests;
        renderForm(guestsData);
        showView('rsvp-view');
        } else {
        showError(data.message || "Token niet gevonden.");
        }
    })
    .catch(err => {
        console.error(err);
        showError("Er is een netwerkfout opgetreden bij het ophalen van gegevens.");
    });
}

function renderForm(guests) {
    const container = document.getElementById('guests-container');
    container.innerHTML = '';

    guests.forEach((guest, index) => {
    const isDaggast = guest.typeGast.toLowerCase() === 'daggast';
    const card = document.createElement('div');
    card.className = 'card';

    let fieldsHTML = '';

    if (isDaggast) {
        fieldsHTML += `
        ${createRadioGroup(index, 'aanwezigCeremonie', 'Aanwezig bij de ceremonie?', guest.aanwezigCeremonie)}
        ${createRadioGroup(index, 'aanwezigDiner', 'Aanwezig bij het diner?', guest.aanwezigDiner, `toggleConditional(${index}, 'diner')`)}
        
        <div id="conditional-diner-${index}" class="conditional-field" style="display: ${guest.aanwezigDiner === 'ja' ? 'block' : 'none'};">
            <div class="form-group">
            <label for="dieet-${index}">Dieetwensen / allergieën diner:</label>
            <input type="text" id="dieet-${index}" name="guests[${index}][dieetwensenDiner]" value="${guest.dieetwensenDiner || ''}" placeholder="bijv. Vegetarisch, Notenallergie">
            </div>
        </div>

        ${createRadioGroup(index, 'aanwezigFeest', 'Aanwezig bij het feest?', guest.aanwezigFeest, `toggleConditional(${index}, 'feest')`)}
        
        <div id="conditional-feest-${index}" class="conditional-field" style="display: ${guest.aanwezigFeest === 'ja' ? 'block' : 'none'};">
            ${createRadioGroup(index, 'blijftSlapen', 'Blijf je slapen?', guest.blijftSlapen)}
        </div>
        `;
    } else {
        fieldsHTML += `
        ${createRadioGroup(index, 'aanwezigFeest', 'Aanwezig bij het feest?', guest.aanwezigFeest)}
        `;
    }

    fieldsHTML += `
        <div class="form-group" style="margin-top:15px;">
        <label for="opmerking-${index}">Opmerking / Berichtje voor het bruidspaar:</label>
        <textarea id="opmerking-${index}" name="guests[${index}][opmerking]" rows="3" placeholder="Optioneel...">${guest.opmerking || ''}</textarea>
        </div>
    `;

    card.innerHTML = `
        <h2 class="guest-title">${guest.voornaam} ${guest.achternaam}</h2>
        ${fieldsHTML}
    `;

    container.appendChild(card);
    });
}

function createRadioGroup(index, fieldName, labelText, currentValue, onChangeFn = '') {
    const isJa = currentValue === 'ja' ? 'checked' : '';
    const isNee = currentValue === 'nee' ? 'checked' : '';

    return `
    <div class="form-group">
        <label>${labelText}</label>
        <div class="radio-group">
        <label class="radio-label">
            <input type="radio" name="guests[${index}][${fieldName}]" value="ja" ${isJa} onchange="${onChangeFn}"> Ja
        </label>
        <label class="radio-label">
            <input type="radio" name="guests[${index}][${fieldName}]" value="nee" ${isNee} onchange="${onChangeFn}"> Nee
        </label>
        </div>
    </div>
    `;
}

function toggleConditional(index, type) {
    if (type === 'diner') {
    const selected = document.querySelector(`input[name="guests[${index}][aanwezigDiner]"]:checked`)?.value;
    const target = document.getElementById(`conditional-diner-${index}`);
    target.style.display = selected === 'ja' ? 'block' : 'none';
    } else if (type === 'feest') {
    const selected = document.querySelector(`input[name="guests[${index}][aanwezigFeest]"]:checked`)?.value;
    const target = document.getElementById(`conditional-feest-${index}`);
    if (target) target.style.display = selected === 'ja' ? 'block' : 'none';
    }
}

document.getElementById('rsvp-form').addEventListener('submit', (e) => {
    e.preventDefault();

    const saveBtn = document.getElementById('save-btn');
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Opslaan...';

    const updates = guestsData.map((guest, index) => {
    const getRadioVal = (field) => document.querySelector(`input[name="guests[${index}][${field}]"]:checked`)?.value || '';
    const getTextVal = (id) => document.getElementById(`${id}-${index}`)?.value || '';

    return {
        sheetRow: guest.sheetRow,
        aanwezigCeremonie: getRadioVal('aanwezigCeremonie'),
        aanwezigDiner: getRadioVal('aanwezigDiner'),
        dieetwensenDiner: getTextVal('dieet'),
        aanwezigFeest: getRadioVal('aanwezigFeest'),
        blijftSlapen: getRadioVal('blijftSlapen'),
        opmerking: document.getElementById(`opmerking-${index}`)?.value || ''
    };
    });

    fetch(SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ updates: updates })
    })
    .then(res => res.json())
    .then(data => {
    if (data.status === 'success') {
        const heeftDaggast = guestsData.some(g => g.typeGast && g.typeGast.toLowerCase() === 'daggast');
        if (heeftDaggast) {
        showView('info-view-dag');
        }
        else {
        showView('info-view-avond');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } 
    else {
        alert('Fout bij opslaan: ' + data.message);
    }
    })
    .catch(err => {
    console.error(err);
    alert('Er is een fout opgetreden bij het verzenden van je antwoorden.');
    })
    .finally(() => {
    saveBtn.disabled = false;
    saveBtn.innerHTML = '<span>Opslaan & Bekijk Praktische Info</span>';
    });
});