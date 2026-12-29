export class PauseMenu {
  constructor(documentRef = document) {
    this.document = documentRef;
  }

  setVisible(visible) {
    this.document.getElementById('pz').style.display = visible ? '' : 'none';
  }
}
