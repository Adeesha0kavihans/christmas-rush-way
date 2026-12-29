export class MainMenu {
  constructor(documentRef = document) {
    this.document = documentRef;
  }

  bind({ play, freePlay, missions, settings }) {
    this.document.getElementById('play').onclick = play;
    this.document.getElementById('pfree').onclick = freePlay;
    this.document.getElementById('mis').onclick = missions;
    this.document.getElementById('gear').onclick = settings;
    this.document.getElementById('opb').onclick = settings;
  }

  setVisible(visible) {
    this.document.getElementById('main').style.display = visible ? 'block' : 'none';
  }
}
