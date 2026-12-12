// Set this to your business WhatsApp number with country code, no + or spaces.
const WHATSAPP_NUMBER = "919955303969";
const UPI_ID = "connect@9955303969";
let cart = [];
function addItem(name, price) {
  const found = cart.find(x => x.name === name);
  if (found) found.qty++; else cart.push({name, price, qty:1});
  document.getElementById("cartCount").textContent = cart.reduce((n,x)=>n+x.qty,0);
  document.getElementById("cartToast").classList.add("show");
}
function checkout() {
  const lines = cart.map(x => `${x.name} x ${x.qty} - ₹${x.price*x.qty}`).join("\n");
  const total = cart.reduce((n,x)=>n+x.price*x.qty,0);
  const upiLink = `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent("Ghar Ka Khana")}&am=${total}&cu=INR&tn=${encodeURIComponent("Ghar Ka Khana food order")}`;
  const message = `Hello Ghar Ka Khana! I would like to place this order:\n${lines}\nTotal: ₹${total}\nUPI ID: ${UPI_ID}\nPayment link: ${upiLink}\nPlease confirm my order and delivery availability.`;
  openWhatsApp(message);
}
function sendEnquiry(e) {
  e.preventDefault();
  const name = document.getElementById("customerName")?.value.trim() || "";
  const phone = document.getElementById("phone")?.value.trim() || "";
  const location = document.getElementById("location")?.value || "";
  const preference = document.getElementById("preference")?.value || "";
  const message = document.getElementById("message")?.value.trim() || "";
  openWhatsApp(`Hello Ghar Ka Khana!\nName: ${name}\nPhone: ${phone}\nLocation: ${location}\nRequirement: ${preference}\nMessage: ${message || "Please share today's menu and pricing."}`);
}
function openWhatsApp(message) {
  if (WHATSAPP_NUMBER.includes("X")) {
    alert("Please configure your WhatsApp number in script.js first.");
    return;
  }
  const cleanPhone = WHATSAPP_NUMBER.replace(/[^0-9]/g, "");
  const encoded = encodeURIComponent(message);
  
  // Seedha WhatsApp desktop / mobile app protocol trigger
  const appUrl = `whatsapp://send?phone=${cleanPhone}&text=${encoded}`;

  // Hidden anchor click so browser doesn't open chrome tabs/redirect to web.whatsapp.com
  const a = document.createElement("a");
  a.href = appUrl;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
document.querySelectorAll(".filter").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".filter").forEach(x=>x.classList.remove("active"));
  button.classList.add("active");
  const filter = button.dataset.filter;
  document.querySelectorAll(".food-card").forEach(card => card.style.display = filter==="all" || card.dataset.category===filter ? "" : "none");
}));