// Sample product dataset
const products = [
  { id:1, name:"Kemeja Linen Putih", price:349000, category:"baju", img:"kemejalineputih.jpg", rating:4.8, sizes:["S","M","L","XL"] },
  { id:2, name:"Celana Chino Slim", price:299000, category:"celana", img:"celanacino.jpg", rating:4.6, sizes:["28","29","30","31","32","33"] },
  { id:3, name:"Blazer Formal", price:679000, category:"baju", img:"blezerformal.jpg", rating:4.7, sizes:["M","L","XL"] },
  { id:4, name:"Belt Kulit Classic", price:159000, category:"belt", img:"belt.jpg", rating:4.5, sizes:["All Size"] },
  { id:5, name:"T-Shirt Premium", price:199000, category:"baju", img:"tsirt.jpg", rating:4.4, sizes:["S","M","L","XL"] },
  { id:6, name:"Celana Kargo", price:339000, category:"celana", img:"celanacargo.jpg", rating:4.3, sizes:["29","30","31","32","33","34"] },
  { id:7, name:"Outer Parka", price:899000, category:"baju", img:"outerparka.jpg", rating:4.9, sizes:["M","L","XL"] },
  { id:8, name:"Belt Minimalis", price:129000, category:"belt", img:"beltminimalis.jpg", rating:4.2, sizes:["All Size"] }
];

let cart = JSON.parse(localStorage.getItem('triya_cart') || '[]');
let currentPage = 1;
const perPage = 8;

// DOM refs
const grid = document.getElementById('products-grid');
const searchInput = document.getElementById('search');
const categoryFilter = document.getElementById('category-filter');
const sortSelect = document.getElementById('sort');
const toast = document.getElementById('toast');
const notifSound = document.getElementById('notifSound');
const cartCountEl = document.getElementById('cart-count');
const cartItemsEl = document.getElementById('cart-items');
const cartTotalEl = document.getElementById('cart-total');
const miniCart = document.getElementById('mini-cart');

// render products
function renderProducts(){
  const q = searchInput.value.trim().toLowerCase();
  const cat = categoryFilter.value;
  let filtered = products.filter(p=>{
    const matchesQ = p.name.toLowerCase().includes(q);
    const matchesCat = (cat==='all') || p.category===cat;
    return matchesQ && matchesCat;
  });

  const sort = sortSelect.value;
  if(sort === 'price-asc') filtered.sort((a,b)=>a.price-b.price);
  else if(sort === 'price-desc') filtered.sort((a,b)=>b.price-a.price);
  else filtered.sort((a,b)=>b.rating - a.rating);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  if (currentPage > totalPages) currentPage = totalPages;
  const start = (currentPage-1) * perPage;
  const pageItems = filtered.slice(start, start + perPage);

  grid.innerHTML = '';
  pageItems.forEach(p=>{
    const el = document.createElement('article');
    el.className = 'card';

    let sizeHTML = "";
    if (p.sizes) {
      sizeHTML = `
        <div class="sizes">
          ${p.sizes.map(s => `<button class="size-btn" data-size="${s}" data-id="${p.id}">${s}</button>`).join('')}
        </div>`;
    }

    el.innerHTML = `
      <div class="media">
        <img src="${p.img}" alt="${escapeHtml(p.name)}" loading="lazy" />
      </div>
      <div class="body">
        <div class="meta">${p.category.toUpperCase()} • ⭐ ${p.rating.toFixed(1)}</div>
        <h3>${escapeHtml(p.name)}</h3>
        <div class="price">Rp ${p.price.toLocaleString()}</div>

        ${sizeHTML}

        <div class="controls">
          <button class="btn-primary" data-id="${p.id}">Tambah ke Keranjang</button>
          <button class="icon-btn wishlist" data-id="${p.id}" title="Wishlist">♡</button>
        </div>
      </div>
    `;
    grid.appendChild(el);
  });

  document.querySelectorAll('.card').forEach((c,i)=>{
    setTimeout(()=>c.classList.add('show'), i*90);
  });

  document.getElementById('page-info').textContent = `${currentPage} / ${totalPages}`;

  document.querySelectorAll('.btn-primary').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      showToast("Pilih ukuran terlebih dahulu!", "error");
    });
  });

  document.querySelectorAll('.size-btn').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const id = +btn.dataset.id;
      const size = btn.dataset.size;
      addToCart(id, size);

      btn.classList.add('selected');
      setTimeout(()=>btn.classList.remove('selected'), 600);
    });
  });

  document.querySelectorAll('.wishlist').forEach(w=>{
    w.addEventListener('click', ()=>showToast('Ditambahkan ke wishlist', 'success'));
  });
}

// escape
function escapeHtml(s){ return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;') }

// cart functions
function addToCart(id, size){
  const prod = products.find(p=>p.id===id);
  if(!prod) return;

  const existing = cart.find(i=>i.id===id && i.size===size);
  if(existing) existing.qty++;
  else cart.push({ id:prod.id, name:prod.name, size:size, price:prod.price, img:prod.img, qty:1 });

  saveCart();
  showToast(`${prod.name} (${size}) ditambahkan`, 'success');
  playSound();
  renderCart();
}

function removeFromCart(index){
  const item = cart[index];
  if(!item) return;
  cart.splice(index,1);
  saveCart();
  showToast(`${item.name} dihapus`, 'error');
  renderCart();
}

function changeQty(index, delta){
  cart[index].qty += delta;
  if(cart[index].qty < 1) cart.splice(index,1);
  saveCart();
  renderCart();
}

function saveCart(){
  localStorage.setItem('triya_cart', JSON.stringify(cart));
  updateCartCount();
}

function renderCart(){
  cartItemsEl.innerHTML = '';
  let total = 0;
  if(cart.length===0){
    cartItemsEl.innerHTML = '<p class="muted">Keranjang kosong</p>';
  } else {
    cart.forEach((it, idx)=>{
      total += it.price * it.qty;
      const row = document.createElement('div');
      row.className = 'cart-row';
      row.innerHTML = `
        <img src="${it.img}" alt="${escapeHtml(it.name)}">
        <div class="info">
          <div style="font-weight:600">${escapeHtml(it.name)} (${it.size})</div>
          <div class="muted">Rp ${it.price.toLocaleString()} • ${it.qty} pcs</div>
          <div class="qty-controls">
            <button data-idx="${idx}" class="dec">−</button>
            <button data-idx="${idx}" class="inc">+</button>
            <button data-idx="${idx}" class="rem">Hapus</button>
          </div>
        </div>
      `;
      cartItemsEl.appendChild(row);
    });
  }

  cartTotalEl.textContent = `Rp ${total.toLocaleString()}`;
  updateCartCount();

  cartItemsEl.querySelectorAll('.dec').forEach(b=>b.addEventListener('click', ()=>changeQty(+b.dataset.idx, -1)));
  cartItemsEl.querySelectorAll('.inc').forEach(b=>b.addEventListener('click', ()=>changeQty(+b.dataset.idx, 1)));
  cartItemsEl.querySelectorAll('.rem').forEach(b=>b.addEventListener('click', ()=>removeFromCart(+b.dataset.idx)));
}

function updateCartCount(){
  const total = cart.reduce((s,i)=>s+i.qty,0);
  cartCountEl.textContent = total;
}

let toastTimer = null;
function showToast(text, type='success'){
  toast.textContent = text;
  toast.classList.add('show');
  if(type==='success') toast.style.background = '#111';
  else if(type==='error') toast.style.background = '#c43';
  else toast.style.background = '#c79b2b';
  if(toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>toast.classList.remove('show'), 2000);
}

function playSound(){
  notifSound.currentTime = 0;
  notifSound.play().catch(()=>{});
}

// UI mini cart
document.getElementById('open-cart').addEventListener('click', ()=> miniCart.classList.toggle('open'));
document.getElementById('close-cart').addEventListener('click', ()=> miniCart.classList.remove('open'));
document.getElementById('clear-cart').addEventListener('click', ()=>{
  cart = [];
  saveCart();
  renderCart();
  showToast('Keranjang dikosongkan','warning');
});

// filters
searchInput.addEventListener('input', ()=>{ currentPage = 1; renderProducts(); });
categoryFilter.addEventListener('change', ()=>{ currentPage = 1; renderProducts(); });
sortSelect.addEventListener('change', ()=>{ currentPage = 1; renderProducts(); });

// pagination
document.getElementById('prev-page').addEventListener('click', ()=>{
  if(currentPage>1){ currentPage--; renderProducts(); }
});
document.getElementById('next-page').addEventListener('click', ()=>{
  const filteredLength = products.filter(p=>{
    const q = searchInput.value.trim().toLowerCase();
    const cat = categoryFilter.value;
    return (cat==='all' || p.category===cat) && p.name.toLowerCase().includes(q);
  }).length;
  const totalPages = Math.max(1, Math.ceil(filteredLength / perPage));
  if(currentPage < totalPages){ currentPage++; renderProducts(); }
});

// keyboard close cart
document.addEventListener('keydown', (e)=>{
  if(e.key==='Escape') miniCart.classList.remove('open');
});

// init
function init(){
  renderProducts();
  renderCart();
  updateCartCount();
  const menuBtn = document.getElementById('menu-toggle');
  menuBtn.addEventListener('click', ()=> document.querySelector('.main-nav').classList.toggle('open'));
}

document.getElementById("checkout").addEventListener("click", function () {
  if (cart.length === 0) {
    showToast("Keranjang masih kosong!");
    return;
  }

  // redirect ke halaman checkout
  window.location.href = "checkout.html";
});

init();
