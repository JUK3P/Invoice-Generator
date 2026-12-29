
// ==========================================
// EVERGLADE WEB STUDIO
// INVOICE GENERATOR
// ==========================================

const invoiceNumber = document.getElementById("invoice-number");
const invoiceDate = document.getElementById("invoice-date");
const dueDate = document.getElementById("due-date");

const clientName = document.getElementById("client-name");
const clientEmail = document.getElementById("client-email");
const clientBusiness = document.getElementById("client-business");

const projectName = document.getElementById("project-name");
const paymentMethod = document.getElementById("payment-method");
const paymentSchedule = document.getElementById("payment-schedule");
const invoiceNotes = document.getElementById("invoice-notes");

const itemsEditor = document.getElementById("items-editor");
const previewItems = document.getElementById("preview-items");
const addItemButton = document.getElementById("add-item");

// ==========================================
// INVOICE STORAGE
// ==========================================

const saveInvoiceButton = document.getElementById("save-invoice");
const savedInvoicesList = document.getElementById("saved-invoices-list");
const newInvoiceButton = document.getElementById("new-invoice");
const invoiceSearch = document.getElementById("invoice-search");
const invoiceStatusFilter = document.getElementById("invoice-status-filter");

const confirmationPopup = document.getElementById("confirmation-popup");
const successPopup = document.getElementById("success-popup");
const popupMessage = document.getElementById("popup-message");

const cancelDeleteButton = document.getElementById("cancel-delete");
const confirmDeleteButton = document.getElementById("confirm-delete");

const printButton = document.getElementById("print-button");
const printButtonBottom = document.getElementById("print-button-bottom");

let invoicePendingDeletion = null;

let savedInvoices = JSON.parse(
    localStorage.getItem("ews-invoices") || "[]"
);

let editingInvoiceId = null;

// ==========================================
// DEFAULT INVOICE DATES
// ==========================================

function getToday() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

invoiceDate.value = getToday();

// ==========================================
// CURRENCY FORMAT
// ==========================================

function formatMoney(amount) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD"
    }).format(amount);
}

// ==========================================
// INVOICE TOTAL
// ==========================================

function calculateInvoiceTotal(invoice) {
    return (invoice.items || []).reduce((total, item) => {
        const quantity = Number(item.quantity) || 0;
        const price = Number(item.price) || 0;

        return total + (quantity * price);
    }, 0);
}

// ==========================================
// DASHBOARD SUMMARY
// ==========================================

function updateDashboardStats() {

    const totalInvoices = savedInvoices.length;

    let paidRevenue = 0;
    let outstanding = 0;
    let overdue = 0;

    savedInvoices.forEach(invoice => {

        const invoiceTotal = calculateInvoiceTotal(invoice);

        if (invoice.status === "Paid") {
            paidRevenue += invoiceTotal;
        } else if (invoice.status === "Overdue") {
            overdue += invoiceTotal;
        } else {
            outstanding += invoiceTotal;
        }

    });

    document.getElementById("stat-total-invoices").textContent =
        totalInvoices;

    document.getElementById("stat-paid-revenue").textContent =
        formatMoney(paidRevenue);

    document.getElementById("stat-outstanding").textContent =
        formatMoney(outstanding);

    document.getElementById("stat-overdue").textContent =
        formatMoney(overdue);
}

// ==========================================
// MONTHLY REVENUE CHART
// ==========================================

function updateRevenueChart() {

    const chart = document.getElementById("revenue-chart");

    const today = new Date();
    const months = [];

    for (let i = 5; i >= 0; i--) {

        const date = new Date(
            today.getFullYear(),
            today.getMonth() - i,
            1
        );

        months.push({
            date: date,
            label: date.toLocaleDateString("en-US", {
                month: "short"
            }),
            total: 0
        });

    }

    savedInvoices.forEach(invoice => {

        if (invoice.status !== "Paid" || !invoice.paidDate) {
            return;
        }

        const paidDate = new Date(invoice.paidDate + "T00:00:00");

        const month = months.find(item =>
            item.date.getFullYear() === paidDate.getFullYear() &&
            item.date.getMonth() === paidDate.getMonth()
        );

        if (!month) return;

        month.total += calculateInvoiceTotal(invoice);

    });

    const highestRevenue = Math.max(
        ...months.map(month => month.total),
        1
    );

    chart.innerHTML = "";

    const bars = document.createElement("div");
    bars.className = "revenue-bars";

    months.forEach(month => {

        const column = document.createElement("div");
        column.className = "revenue-column";

        const amount = document.createElement("span");
        amount.className = "revenue-amount";
        amount.textContent = formatMoney(month.total);

        const track = document.createElement("div");
        track.className = "revenue-bar-track";

        const bar = document.createElement("div");
        bar.className = "revenue-bar";

        bar.style.height =
            `${(month.total / highestRevenue) * 100}%`;

        const label = document.createElement("span");
        label.className = "revenue-month";
        label.textContent = month.label;

        track.appendChild(bar);

        column.appendChild(amount);
        column.appendChild(track);
        column.appendChild(label);

        bars.appendChild(column);

    });

    chart.appendChild(bars);
}

// ==========================================
// DATE FORMAT
// ==========================================

function formatDate(dateValue) {

    if (!dateValue) return "—";

    const [year, month, day] = dateValue.split("-");

    return `${month}/${day}/${year}`;
}

// ==========================================
// ADD INVOICE ITEM
// ==========================================

function addInvoiceItem(description = "", quantity = 1, price = 0) {

    const item = document.createElement("div");
    item.className = "item-editor";

    const descriptionInput = document.createElement("input");
    descriptionInput.type = "text";
    descriptionInput.className = "item-description";
    descriptionInput.placeholder = "Item description";
    descriptionInput.value = description;
    descriptionInput.setAttribute("aria-label", "Item description");

    const fields = document.createElement("div");
    fields.className = "item-fields";

    const quantityInput = document.createElement("input");
    quantityInput.type = "number";
    quantityInput.className = "item-quantity";
    quantityInput.step = "0.01";
    quantityInput.value = quantity;
    quantityInput.setAttribute("aria-label", "Quantity");
    quantityInput.title = "Use a negative number to subtract from the total";

    const priceInput = document.createElement("input");
    priceInput.type = "number";
    priceInput.className = "item-price";
    priceInput.step = "0.01";
    priceInput.value = price;
    priceInput.setAttribute("aria-label", "Unit price");
    priceInput.title = "Use a negative number to subtract from the total";

    fields.appendChild(quantityInput);
    fields.appendChild(priceInput);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-item";
    removeButton.textContent = "Remove Item";

    item.appendChild(descriptionInput);
    item.appendChild(fields);
    item.appendChild(removeButton);

    itemsEditor.appendChild(item);

    updateInvoice();
}

// ==========================================
// COLLECT INVOICE DATA
// ==========================================

function collectInvoiceData() {

    const items = Array.from(
        document.querySelectorAll(".item-editor")
    ).map(item => ({
        description: item.querySelector(".item-description").value,
        quantity: item.querySelector(".item-quantity").value,
        price: item.querySelector(".item-price").value
    }));

    const existingInvoice = savedInvoices.find(
        saved => saved.id === editingInvoiceId
    );

    return {
        id: editingInvoiceId || crypto.randomUUID(),
        number: invoiceNumber.value,
        date: invoiceDate.value,
        dueDate: dueDate.value,
        clientName: clientName.value,
        clientEmail: clientEmail.value,
        clientBusiness: clientBusiness.value,
        projectName: projectName.value,
        paymentMethod: paymentMethod.value,
        paymentSchedule: paymentSchedule.value,
        status: existingInvoice?.status || "Pending",
        paidDate: existingInvoice?.paidDate || null,
        notes: invoiceNotes.value,
        items: items
    };
}

// ==========================================
// REMOVE INVOICE ITEM
// ==========================================

itemsEditor.addEventListener("click", function(event) {

    if (event.target.classList.contains("remove-item")) {

        event.target.closest(".item-editor").remove();

        updateInvoice();
    }

});

// ==========================================
// UPDATE LIVE INVOICE
// ==========================================

function updateInvoice() {

    document.getElementById("preview-number").textContent =
        invoiceNumber.value || "—";

    document.getElementById("preview-date").textContent =
        formatDate(invoiceDate.value);

    document.getElementById("preview-due").textContent =
        formatDate(dueDate.value);

    document.getElementById("preview-client").textContent =
        clientName.value || "Client Name";

    document.getElementById("preview-business").textContent =
        clientBusiness.value;

    document.getElementById("preview-email").textContent =
        clientEmail.value;

    document.getElementById("preview-project").textContent =
        projectName.value || "Website Development";

    document.getElementById("preview-payment").textContent =
        paymentMethod.value;

    document.getElementById("preview-notes").textContent =
        invoiceNotes.value || "No additional notes.";

    previewItems.innerHTML = "";

    let grandTotal = 0;

    const items = document.querySelectorAll(".item-editor");

    items.forEach(function(item) {

        const description =
            item.querySelector(".item-description").value.trim();

        const quantityInput =
            item.querySelector(".item-quantity");

        const priceInput =
            item.querySelector(".item-price");

        const quantity = Number(quantityInput.value) || 0;
        const price = Number(priceInput.value) || 0;

        const itemTotal = quantity * price;

        grandTotal += itemTotal;

        const row = document.createElement("tr");

        const descriptionCell = document.createElement("td");
        descriptionCell.textContent = description || "Untitled item";

        const quantityCell = document.createElement("td");
        quantityCell.textContent = quantity;

        const priceCell = document.createElement("td");
        priceCell.textContent = formatMoney(price);

        const totalCell = document.createElement("td");
        totalCell.textContent = formatMoney(itemTotal);

        row.appendChild(descriptionCell);
        row.appendChild(quantityCell);
        row.appendChild(priceCell);
        row.appendChild(totalCell);

        previewItems.appendChild(row);

    });

    document.getElementById("preview-total").textContent =
        formatMoney(grandTotal);

    const splitMode = paymentSchedule.value === "split";

    document.getElementById("preview-schedule").textContent =
        splitMode ? "50% deposit now, 50% at launch" : "Pay in full";

    const splitRow = document.getElementById("preview-split-row");
    if (splitRow) {
        splitRow.hidden = !splitMode;
        if (splitMode) {
            const half = grandTotal / 2;
            document.getElementById("preview-deposit").textContent = formatMoney(half);
            document.getElementById("preview-final").textContent = formatMoney(grandTotal - half);
        }
    }
}

paymentSchedule.addEventListener("change", updateInvoice);

// ==========================================
// ADD ITEM BUTTON
// ==========================================

addItemButton.addEventListener("click", function() {
    addInvoiceItem("", 1, 0);
});

// ==========================================
// LIVE INPUT UPDATES
// ==========================================

const invoiceInputs = [
    invoiceNumber,
    invoiceDate,
    dueDate,
    clientName,
    clientEmail,
    clientBusiness,
    projectName,
    paymentMethod,
    invoiceNotes
];

invoiceInputs.forEach(function(input) {

    input.addEventListener("input", updateInvoice);
    input.addEventListener("change", updateInvoice);

});

itemsEditor.addEventListener("input", updateInvoice);

// ==========================================
// PRINT / SAVE PDF
// ==========================================

function printInvoice() {
    window.print();
}

printButton.addEventListener("click", printInvoice);
printButtonBottom.addEventListener("click", printInvoice);

// ==========================================
// COPY INVOICE AS IMAGE
// ==========================================

const copyImageButton = document.getElementById("copy-image-button");

copyImageButton.addEventListener("click", async () => {

    try {

        copyImageButton.textContent = "Creating Image...";

        const invoice = document.getElementById("invoice-preview");

        const canvas = await html2canvas(invoice, {
            backgroundColor: "#ffffff",
            scale: 2
        });

        canvas.toBlob(async (blob) => {

            if (!blob) {
                alert("Could not create invoice image.");
                copyImageButton.textContent = "Copy Invoice Image";
                return;
            }

            try {

                await navigator.clipboard.write([
                    new ClipboardItem({
                        "image/png": blob
                    })
                ]);

                copyImageButton.textContent = "Copied!";

            } catch (error) {

                alert("Your browser could not copy the image. Try using Print / Save PDF instead.");
                copyImageButton.textContent = "Copy Invoice Image";

            }

        }, "image/png");

    } catch (error) {

        console.error(error);

        alert("Something went wrong creating the invoice image.");
        copyImageButton.textContent = "Copy Invoice Image";

    }

});

// ==========================================
// COPY EMAIL TEMPLATE
// ==========================================

const copyEmailTemplateButton = document.getElementById("copy-email-template");

const EMAIL_TEMPLATE = `Hi [Customer Name],

Thanks for telling me about [Business Name]. Here is the quote for your new website.

Package: [Package Name] — $[Package Price]
Add-ons: [Add-ons] — $[Add-ons Total]
Estimated total: $[Estimated Total]

What is included:
[Included items from the package]

Timeline: Most websites take 1 to 5 weeks from the day you send your text and photos. Planned timeline for this project: [Timeline].

Payment: You pay by check only, in two parts: 50% when you accept the invoice, and 50% when the website is ready to launch. I send an invoice by email with the exact amount. If you are not happy with the website, you can use a revision round or ask for a full refund. You own the design and code after the final payment, and I hand over all files when the site goes live.

Not included: Hosting, a domain name, and third-party services cost extra. A domain name usually costs about $10–$15 a year.

Next step: Reply to this email and confirm the quote. Then I will send the invoice and a short list of what I need from you to start.

Questions? Just reply to this email.

Julian Kepner
Founder, Everglade Web Studio
julian.kepner@icloud.com
https://juk3p.github.io/evergladewebstudio.io`;

let copyEmailResetTimer = null;

async function copyTextToClipboard(text) {

    if (navigator.clipboard && navigator.clipboard.writeText) {

        try {

            await navigator.clipboard.writeText(text);
            return true;

        } catch (error) {

            // Fall through to the older copy method below.

        }

    }

    try {

        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.top = "-9999px";
        area.style.opacity = "0";

        document.body.appendChild(area);
        area.select();

        const copied = document.execCommand("copy");

        document.body.removeChild(area);

        return copied;

    } catch (error) {

        return false;

    }

}

if (copyEmailTemplateButton) {

    copyEmailTemplateButton.addEventListener("click", async () => {

        const copied = await copyTextToClipboard(EMAIL_TEMPLATE.replace(/\r\n/g, "\n"));

        if (copied) {

            copyEmailTemplateButton.textContent = "Copied!";
            copyEmailTemplateButton.classList.add("copied");

        } else {

            copyEmailTemplateButton.textContent = "Copy failed";
            alert("Your browser could not copy the proposal template. Please try again.");

        }

        clearTimeout(copyEmailResetTimer);

        copyEmailResetTimer = setTimeout(() => {

            copyEmailTemplateButton.textContent = "Copy Proposal Template";
            copyEmailTemplateButton.classList.remove("copied");

        }, 2000);

    });

}

// ==========================================
// AUTOMATIC INVOICE NUMBERS
// ==========================================

function getNextInvoiceNumber() {

    const highestNumber = savedInvoices.reduce((highest, invoice) => {

        const match = (invoice.number || "").match(/^EWS-(\d+)$/);

        if (!match) return highest;

        return Math.max(highest, Number(match[1]));

    }, 0);

    return `EWS-${String(highestNumber + 1).padStart(4, "0")}`;
}

// ==========================================
// NEW INVOICE
// ==========================================

function startNewInvoice() {

    editingInvoiceId = null;

    invoiceNumber.value = getNextInvoiceNumber();

    invoiceDate.value = getToday();
    dueDate.value = "";

    clientName.value = "";
    clientEmail.value = "";
    clientBusiness.value = "";

    projectName.value = "";
    paymentMethod.value = "Check";
    paymentSchedule.value = "full";
    invoiceNotes.value = "";

    itemsEditor.innerHTML = "";

    addInvoiceItem("Website Development Package", 1, 599);

    updateInvoice();
}

// ==========================================
// AUTOMATIC OVERDUE DETECTION
// ==========================================

function updateAutomaticStatuses() {

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    savedInvoices.forEach(invoice => {

        // Paid invoices must never become overdue.
        if (invoice.status === "Paid") {
            return;
        }

        // Automatically determine the status of unpaid invoices.
        if (invoice.dueDate) {

            const due = new Date(invoice.dueDate + "T00:00:00");

            invoice.status = due < today ? "Overdue" : "Pending";

        } else {

            invoice.status = "Pending";

        }

    });

}

// ==========================================
// RENDER SAVED INVOICES
// ==========================================

function renderSavedInvoices() {

    // Clear existing cards before creating new ones.
    savedInvoicesList.innerHTML = "";

    // Update automatic overdue statuses.
    updateAutomaticStatuses();

    // Save any automatic status changes.
    localStorage.setItem(
        "ews-invoices",
        JSON.stringify(savedInvoices)
    );

    updateDashboardStats();
    updateRevenueChart();

    if (savedInvoices.length === 0) {
        savedInvoicesList.textContent = "No saved invoices yet.";
        return;
    }

    const searchTerm = invoiceSearch.value.trim().toLowerCase();
    const selectedStatus = invoiceStatusFilter.value;

    const filteredInvoices = savedInvoices.filter(invoice => {

        const matchesSearch =
            (invoice.clientName || "").toLowerCase().includes(searchTerm) ||
            (invoice.number || "").toLowerCase().includes(searchTerm);

        const matchesStatus =
            selectedStatus === "All" ||
            (invoice.status || "Pending") === selectedStatus;

        return matchesSearch && matchesStatus;

    });

    if (filteredInvoices.length === 0) {

        savedInvoicesList.textContent =
            "No invoices match your search or filter.";

        return;
    }

    filteredInvoices.forEach(invoice => {

        const invoiceCard = document.createElement("div");
        invoiceCard.className = "saved-invoice-card";

        const title = document.createElement("h3");
        title.textContent = invoice.number || "Untitled Invoice";

        const details = document.createElement("p");

        details.textContent =
            `${invoice.clientName || "No client"} • ${invoice.projectName || "No project"}`;

        const status = document.createElement("span");

        status.className =
            `invoice-status ${(invoice.status || "Pending").toLowerCase()}`;

        status.textContent = invoice.status || "Pending";

        // STATUS DROPDOWN
        const statusSelect = document.createElement("select");
        statusSelect.className = "status-select";

        ["Pending", "Paid", "Overdue"].forEach(option => {

            const optionElement = document.createElement("option");

            optionElement.value = option;
            optionElement.textContent = option;

            if ((invoice.status || "Pending") === option) {
                optionElement.selected = true;
            }

            statusSelect.appendChild(optionElement);

        });

        statusSelect.addEventListener("change", function() {

            // Update the existing invoice object.
            invoice.status = statusSelect.value;

            if (invoice.status === "Paid") {

                invoice.paidDate = getToday();

            } else {

                invoice.paidDate = null;

            }

            // Save the updated existing invoice.
            localStorage.setItem(
                "ews-invoices",
                JSON.stringify(savedInvoices)
            );

            // Refresh the list without creating another invoice.
            renderSavedInvoices();

        });

        // OPEN INVOICE BUTTON
        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.textContent = "Open Invoice";
        editButton.className = "secondary-button";

        editButton.addEventListener("click", function() {
            loadInvoice(invoice.id);
        });

        // DELETE INVOICE BUTTON
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete Invoice";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", function() {
            showDeletePopup(invoice);
        });

        invoiceCard.appendChild(title);
        invoiceCard.appendChild(details);
        invoiceCard.appendChild(status);
        invoiceCard.appendChild(statusSelect);
        invoiceCard.appendChild(editButton);
        invoiceCard.appendChild(deleteButton);

        savedInvoicesList.appendChild(invoiceCard);

    });

}

// ==========================================
// SEARCH AND FILTER
// ==========================================

invoiceSearch.addEventListener("input", renderSavedInvoices);

invoiceStatusFilter.addEventListener("change", renderSavedInvoices);

// ==========================================
// LOAD SAVED INVOICE
// ==========================================

function loadInvoice(id) {

    const invoice = savedInvoices.find(
        saved => saved.id === id
    );

    if (!invoice) return;

    editingInvoiceId = invoice.id;

    invoiceNumber.value = invoice.number;
    invoiceDate.value = invoice.date;
    dueDate.value = invoice.dueDate || "";

    clientName.value = invoice.clientName || "";
    clientEmail.value = invoice.clientEmail || "";
    clientBusiness.value = invoice.clientBusiness || "";

    projectName.value = invoice.projectName || "";
    paymentMethod.value = invoice.paymentMethod || "Check";
    paymentSchedule.value = invoice.paymentSchedule === "split" ? "split" : "full";
    invoiceNotes.value = invoice.notes || "";

    itemsEditor.innerHTML = "";

    (invoice.items || []).forEach(item => {

        addInvoiceItem(
            item.description,
            item.quantity,
            item.price
        );

    });

    updateInvoice();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}

// ==========================================
// SAVE INVOICE
// ==========================================

function saveCurrentInvoice() {

    const invoice = collectInvoiceData();

    const existingIndex = savedInvoices.findIndex(
        saved => saved.id === invoice.id
    );

    if (existingIndex !== -1) {

        // Replace the existing invoice instead of adding another.
        savedInvoices[existingIndex] = invoice;

    } else {

        // Only add a new invoice when it does not already exist.
        savedInvoices.push(invoice);

    }

    localStorage.setItem(
        "ews-invoices",
        JSON.stringify(savedInvoices)
    );

    editingInvoiceId = invoice.id;

    renderSavedInvoices();

    showSuccessPopup();

}

saveInvoiceButton.addEventListener("click", saveCurrentInvoice);

// ==========================================
// INITIALIZE SAVED INVOICES
// ==========================================

renderSavedInvoices();

newInvoiceButton.addEventListener("click", startNewInvoice);

startNewInvoice();

// ==========================================
// DELETE CONFIRMATION POPUP
// ==========================================

function showDeletePopup(invoice) {

    invoicePendingDeletion = invoice;

    popupMessage.textContent =
        `Are you sure you want to delete invoice ${invoice.number}?`;

    confirmationPopup.classList.add("active");

}

function closeDeletePopup() {

    confirmationPopup.classList.remove("active");

    invoicePendingDeletion = null;

}

cancelDeleteButton.addEventListener("click", closeDeletePopup);

confirmDeleteButton.addEventListener("click", function() {

    if (!invoicePendingDeletion) return;

    const invoiceId = invoicePendingDeletion.id;

    savedInvoices = savedInvoices.filter(
        invoice => invoice.id !== invoiceId
    );

    localStorage.setItem(
        "ews-invoices",
        JSON.stringify(savedInvoices)
    );

    if (editingInvoiceId === invoiceId) {
        startNewInvoice();
    }

    closeDeletePopup();

    renderSavedInvoices();

});

// ==========================================
// SUCCESS POPUP
// ==========================================

function showSuccessPopup() {

    successPopup.classList.add("active");

    setTimeout(() => {
        successPopup.classList.remove("active");
    }, 3000);

}

// ==========================================
// INITIAL PREVIEW
// ==========================================

updateInvoice();

// ==========================================
// PREFILL FROM PROJECT TRACKER
// ==========================================

function applyInvoicePrefill() {

    const params = new URLSearchParams(window.location.search);
    const client = (params.get("client") || "").trim();
    const email = (params.get("email") || "").trim();
    const project = (params.get("project") || "").trim();
    const packageName = (params.get("package") || "").trim();

    if (!client && !email && !project && !packageName) return;

    const packagePrices = {
        Starter: 599,
        Professional: 999,
        Premium: 1799
    };

    editingInvoiceId = null;
    invoiceNumber.value = getNextInvoiceNumber();
    invoiceDate.value = getToday();
    dueDate.value = "";

    if (client) clientName.value = client;
    if (email) clientEmail.value = email;
    if (project) projectName.value = project;

    itemsEditor.innerHTML = "";

    if (packageName) {
        const price = Object.prototype.hasOwnProperty.call(packagePrices, packageName)
            ? packagePrices[packageName]
            : 0;
        addInvoiceItem(packageName + " website package", 1, price);
    } else {
        addInvoiceItem("Website Development Package", 1, 599);
    }

    const note = document.getElementById("prefill-note");
    if (note) {
        const bits = ["Prefilled from Project Tracker"];
        if (project) bits.push(project);
        if (client) bits.push(client);
        note.textContent = bits.join(" · ");
        note.hidden = false;
    }

    if (window.history && history.replaceState) {
        history.replaceState(null, "", window.location.pathname);
    }

    updateInvoice();
}

applyInvoicePrefill();

// ==========================================
// IMPORT FROM CLIENT HUB
// ==========================================

const CLIENT_HUB_HANDOFF_KEY = "ews-clientHub-handoff";

function readClientHubHandoff() {
    let raw = null;
    try {
        raw = JSON.parse(localStorage.getItem(CLIENT_HUB_HANDOFF_KEY) || "null");
    } catch (error) {
        raw = null;
    }
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.invoices)) {
        return null;
    }
    return raw;
}

function normalizeIsoDate(value) {
    const text = String(value || "");
    if (text.length !== 10 || text[4] !== "-" || text[7] !== "-") return "";
    const parsed = new Date(text + "T00:00:00");
    return isNaN(parsed.getTime()) ? "" : text;
}

function importFromClientHub() {

    const statusLine = document.getElementById("import-status");

    const handoff = readClientHubHandoff();

    if (!handoff) {
        if (statusLine) {
            statusLine.textContent = "No Client Hub data found on this browser. Open Client Hub, sign in, then try again.";
        }
        return;
    }

    if (handoff.invoices.length === 0) {
        if (statusLine) {
            statusLine.textContent = "Client Hub has no invoices yet.";
        }
        return;
    }

    const clients = Array.isArray(handoff.clients) ? handoff.clients : [];
    let created = 0;
    let updated = 0;
    let skipped = 0;

    handoff.invoices.forEach((inv) => {

        if (!inv || typeof inv !== "object") {
            skipped++;
            return;
        }

        const number = String(inv.number || "").trim();
        if (!number) {
            skipped++;
            return;
        }

        const client = clients.find((c) => c && c.id && c.id === inv.clientId) || null;
        const clientNameValue = client ? String(client.name || "") : "";
        const clientEmailValue = client ? String(client.email || "") : "";
        const clientBusinessValue = client ? String(client.company || "") : "";

        const total = Math.max(0, Number(inv.amount) || 0);
        const status = String(inv.status || "").trim().toLowerCase() === "paid" ? "Paid" : "Pending";
        const date = normalizeIsoDate(inv.issued) || getToday();
        const due = normalizeIsoDate(inv.dueDate);
        const notes = String(inv.notes || "");

        let existing = savedInvoices.find((saved) => saved.id === inv.id);
        if (!existing) {
            existing = savedInvoices.find(
                (saved) => (saved.number || "").trim().toLowerCase() === number.toLowerCase()
            );
        }

        if (existing) {

            existing.number = number;
            existing.date = date;
            existing.dueDate = due;

            if (clientNameValue) existing.clientName = clientNameValue;
            if (clientEmailValue) existing.clientEmail = clientEmailValue;
            if (clientBusinessValue) existing.clientBusiness = clientBusinessValue;

            existing.status = status;
            existing.paidDate = status === "Paid" ? (existing.paidDate || getToday()) : null;

            const existingTotal = calculateInvoiceTotal(existing);

            if (Math.abs(existingTotal - total) > 0.005) {
                existing.items = [{
                    description: notes.trim() || existing.projectName || "Website project",
                    quantity: 1,
                    price: total
                }];
            }

            if (!existing.notes && notes) {
                existing.notes = notes;
            }

            updated++;

        } else {

            const id = (typeof inv.id === "string" && inv.id && inv.id.length <= 100 && inv.id.indexOf("/") === -1)
                ? inv.id
                : crypto.randomUUID();

            savedInvoices.push({
                id: id,
                number: number,
                date: date,
                dueDate: due,
                clientName: clientNameValue,
                clientEmail: clientEmailValue,
                clientBusiness: clientBusinessValue,
                projectName: "",
                paymentMethod: "Check",
                paymentSchedule: "full",
                status: status,
                paidDate: status === "Paid" ? getToday() : null,
                notes: notes,
                items: [{
                    description: notes.trim() || "Website project",
                    quantity: 1,
                    price: total
                }]
            });

            created++;

        }

    });

    localStorage.setItem("ews-invoices", JSON.stringify(savedInvoices));

    renderSavedInvoices();

    if (statusLine) {
        statusLine.textContent = "Imported from Client Hub: " + created + " new, " + updated + " updated" +
            (skipped ? ", " + skipped + " skipped" : "") + ".";
    }

}

const importClientHubButton = document.getElementById("import-clienthub");

if (importClientHubButton) {
    importClientHubButton.addEventListener("click", importFromClientHub);
}


console.log("Everglade Web Studio Invoice Generator loaded!");
