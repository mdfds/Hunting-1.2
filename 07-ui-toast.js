'use strict';

function showToast(text) {
  const box = document.getElementById('toast-box');
  const txt = document.getElementById('toast-text');
  if (!box || !txt) return;
  txt.textContent = text;
  box.classList.remove('opacity-0');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    box.classList.add('opacity-0');
  }, 2000);
}

