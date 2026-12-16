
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

let invoicePendingDeletion = null;
let savedInvoices = JSON.parse(
    localStorage.getItem("ews-invoices") || "[]"
);

let editingInvoiceId = null;
const printButton = document.getElementById("print-button");
const printButtonBottom = document.getElementById("print-button-bottom");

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
// DASHBOARD SUMMARY
// ==========================================

function updateDashboardStats() {

    const totalInvoices = savedInvoices.length;

    let paidRevenue = 0;
    let outstanding = 0;
    let overdue = 0;

    savedInvoices.forEach(invoice => {

        const invoiceTotal = (invoice.items || []).reduce(
            (total, item) => {
                const quantity = Math.max(0, Number(item.quantity) || 0);
                const price = Math.max(0, Number(item.price) || 0);

                return total + (quantity * price);
            },
            0
        );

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

    // Get the last 6 months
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

    // Calculate paid revenue for each month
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

        const invoiceTotal = (invoice.items || []).reduce(
            (total, item) => {
                return total +
                    (Math.max(0, Number(item.quantity) || 0) *
                     Math.max(0, Number(item.price) || 0));
            },
            0
        );

        month.total += invoiceTotal;
    });

    // Find the highest monthly revenue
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
    quantityInput.min = "0.01";
    quantityInput.step = "0.01";
    quantityInput.value = quantity;
    quantityInput.setAttribute("aria-label", "Quantity");

    const priceInput = document.createElement("input");
    priceInput.type = "number";
    priceInput.className = "item-price";
    priceInput.min = "0";
    priceInput.step = "0.01";
    priceInput.value = price;
    priceInput.setAttribute("aria-label", "Unit price");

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
status: savedInvoices.find(saved => saved.id === editingInvoiceId)?.status || "Pending",
paidDate: savedInvoices.find(saved => saved.id === editingInvoiceId)?.paidDate || null,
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

    // Invoice information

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

    // Invoice items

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

        const quantity = Math.max(0, Number(quantityInput.value) || 0);
        const price = Math.max(0, Number(priceInput.value) || 0);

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

    // Update grand total

    document.getElementById("preview-total").textContent =
        formatMoney(grandTotal);

}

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

// Initial preview

updateInvoice();

console.log("Everglade Web Studio Invoice Generator loaded!");
// =====================================
// COPY INVOICE AS IMAGE
// =====================================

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
// AUTOMATIC INVOICE NUMBERS
// ==========================================

function getNextInvoiceNumber() {

    const highestNumber = savedInvoices.reduce((highest, invoice) => {

        const match = invoice.number.match(/^EWS-(\d+)$/);

        if (!match) return highest;

        return Math.max(highest, Number(match[1]));

    }, 0);

    return `EWS-${String(highestNumber + 1).padStart(4, "0")}`;
}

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
    invoiceNotes.value = "";

    itemsEditor.innerHTML = "";

    addInvoiceItem("Website Development Package", 1, 199);

    updateInvoice();
}
// ==========================================
// SAVE INVOICE
// ==========================================

function renderSavedInvoices() {
    savedInvoices.forEach(invoice => {
        if (invoice.status === "Paid") return;

        if (invoice.dueDate) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const due = new Date(invoice.dueDate + "T00:00:00");

            invoice.status = due < today ? "Overdue" : "Pending";
        } else {
            invoice.status = "Pending";
        }
    });

    localStorage.setItem("ews-invoices", JSON.stringify(savedInvoices));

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
        status.className = `invoice-status ${(invoice.status || "Pending").toLowerCase()}`;
        status.textContent = invoice.status || "Pending";

        const statusSelect = document.createElement("select");
        statusSelect.className = "status-select";

        ["Pending", "Paid"].forEach(option => {
            const optionElement = document.createElement("option");
            optionElement.value = option;
            optionElement.textContent = option;

            if ((invoice.status || "Pending") === option) {
                optionElement.selected = true;
            }

            statusSelect.appendChild(optionElement);
        });

       statusSelect.addEventListener("change", function() {
    invoice.status = statusSelect.value;

    if (invoice.status === "Paid") {
        invoice.paidDate = getToday();
    } else {
        invoice.paidDate = null;
    }

            localStorage.setItem(
                "ews-invoices",
                JSON.stringify(savedInvoices)
            );

            renderSavedInvoices();
        });

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Open Invoice";
        editButton.className = "secondary-button";

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete Invoice";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", function() {
            showDeletePopup(invoice);
        });

        editButton.addEventListener("click", function() {
            loadInvoice(invoice.id);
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
    dueDate.value = invoice.dueDate;

    clientName.value = invoice.clientName;
    clientEmail.value = invoice.clientEmail;
    clientBusiness.value = invoice.clientBusiness;

    projectName.value = invoice.projectName;
    paymentMethod.value = invoice.paymentMethod;
    invoiceNotes.value = invoice.notes;

    itemsEditor.innerHTML = "";

    invoice.items.forEach(item => {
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
function saveCurrentInvoice() {

    const invoice = collectInvoiceData();

    const existingIndex = savedInvoices.findIndex(
        saved => saved.id === invoice.id
    );

    if (existingIndex !== -1) {
        savedInvoices[existingIndex] = invoice;
    } else {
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

// Display previously saved invoices
renderSavedInvoices();

newInvoiceButton.addEventListener("click", startNewInvoice);

startNewInvoice();
// CUSTOM DELETE CONFIRMATION POPUP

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

    localStorage.setItem("ews-invoices", JSON.stringify(savedInvoices));

    if (editingInvoiceId === invoiceId) {
        startNewInvoice();
    }

    closeDeletePopup();
    renderSavedInvoices();
});
function showSuccessPopup() {
    successPopup.classList.add("active");

    setTimeout(() => {
        successPopup.classList.remove("active");
    }, 3000);
}