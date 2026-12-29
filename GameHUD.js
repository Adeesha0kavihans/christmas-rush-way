export class GameHUD {
  constructor(documentRef = document) {
    this.document = documentRef;
  }

  update({ distance, stars, boards, powerups }) {
    this.document.getElementById('sc').textContent = `${distance | 0} m`;
    this.document.getElementById('co').textContent = stars;
    this.document.getElementById('hb').textContent = `🛹 ${boards}`;
    this.document.getElementById('pw').textContent = powerups;
  }
}
