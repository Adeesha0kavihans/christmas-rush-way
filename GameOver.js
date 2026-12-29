export class GameOver {
  constructor(documentRef = document) {
    this.document = documentRef;
  }

  present(message, actionLabel) {
    this.document.getElementById('msg').textContent = message;
    this.document.getElementById('go').textContent = actionLabel;
  }
}
