import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc
} from 'firebase/firestore';
import { isAdminUser } from './auth.js';

const AD_IDS = Array.from({ length: 15 }, (_, index) => `ad${index + 1}`);
const element = (id) => document.getElementById(id);

export function initializeAds(db) {
  let ads = {};
  let bag = [];
  let lastAd = '';
  let adTimer = 0;
  let playSeconds = 0;

  const pickAd = () => {
    const available = AD_IDS.filter((id) => ads[id]);
    if (!available.length) return null;
    bag = bag.filter((id) => ads[id]);
    if (!bag.length) {
      bag = available.slice();
      for (let i = bag.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.length > 1 && bag[bag.length - 1] === lastAd) {
        const j = (Math.random() * (bag.length - 1)) | 0;
        [bag[bag.length - 1], bag[j]] = [bag[j], bag[bag.length - 1]];
      }
    }
    lastAd = bag.pop();
    return ads[lastAd];
  };

  const setLink = (link, ad) => {
    link.textContent = ad.label;
    if (typeof ad.link === 'string' && ad.link.startsWith('https://')) {
      link.href = ad.link;
      link.style.display = '';
    } else {
      link.style.display = 'none';
    }
  };

  window.nextAd = () => {
    const box = element('adbox');
    const ad = pickAd();
    if (!ad) {
      box.style.display = 'none';
      return;
    }
    element('adtext').textContent = ad.text;
    setLink(element('adlink'), ad);
    box.style.display = 'block';
  };

  window.armoryAd = () => {
    const box = element('adarm');
    const ad = pickAd();
    if (!ad) {
      box.style.display = 'none';
      return;
    }
    box.querySelector('p').textContent = ad.text;
    setLink(box.querySelector('a'), ad);
    box.style.display = 'block';
  };

  window.hideLiveAd = () => {
    clearTimeout(adTimer);
    element('adrun').style.display = 'none';
  };

  window.runAd = () => {
    const box = element('adrun');
    const ad = pickAd();
    if (!ad) return;
    box.querySelector('p').textContent = ad.text;
    box.querySelector('span').textContent = `${ad.label} · pause to open`;
    box.style.display = 'block';
    clearTimeout(adTimer);
    adTimer = setTimeout(() => {
      box.style.display = 'none';
    }, 7000);
  };

  const timer = setInterval(() => {
    const game = window.gameBridge;
    if (game?.run && !game.fight && !game.paused && !document.hidden && ++playSeconds >= 300) {
      playSeconds = 0;
      window.runAd();
    }
  }, 1000);

  onSnapshot(
    collection(db, 'ads'),
    (snapshot) => {
      ads = {};
      snapshot.forEach((entry) => {
        if (AD_IDS.includes(entry.id)) ads[entry.id] = entry.data();
      });
      window.nextAd();
    },
    (error) => console.error('Firestore ads listener failed:', error)
  );

  const renderEditor = () => {
    const box = element('slots');
    box.innerHTML = '';
    AD_IDS.forEach((id, index) => {
      const ad = ads[id] || {};
      const row = document.createElement('div');
      row.innerHTML = `<b>Ad ${index + 1} ${ads[id] ? '(Live)' : '(empty)'}</b><textarea rows="2" maxlength="160" placeholder="Ad text"></textarea><input maxlength="30" placeholder="Button label"><input type="url" maxlength="500" placeholder="https://..."><button>${ads[id] ? '💾 Save' : '🚀 Publish'}</button><button class="del">🗑️ Delete</button><hr>`;
      const [text, label, url] = row.querySelectorAll('textarea,input');
      const [save, remove] = row.querySelectorAll('button');
      text.value = ad.text || '';
      label.value = ad.label || '';
      url.value = ad.link || '';

      const finish = (message) => () => {
        alert(message);
        renderEditor();
      };
      const fail = (error) => alert(`Failed: ${error.message}`);

      save.onclick = () => {
        const record = {
          text: text.value.trim(),
          label: label.value.trim(),
          link: url.value.trim()
        };
        if (!record.text || !record.label || !record.link.startsWith('https://')) {
          alert('Text, button label and an https:// link are required');
          return;
        }
        setDoc(doc(db, 'ads', id), record).then(finish('Published ✔'), fail);
      };
      remove.onclick = () => {
        if (ads[id] && confirm('Delete this ad?')) {
          deleteDoc(doc(db, 'ads', id)).then(finish('Deleted'), fail);
        }
      };
      box.appendChild(row);
    });
  };

  element('adm').onclick = () => {
    if (isAdminUser(window.gameBridge?.user)) {
      renderEditor();
      element('admin').style.display = 'block';
    }
  };
  element('adx').onclick = () => {
    element('admin').style.display = 'none';
  };

  return () => {
    clearInterval(timer);
    clearTimeout(adTimer);
  };
}
