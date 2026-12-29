export class WorldManager {
  constructor(scene, chunkLength, removeChunk, createChunk) {
    this.scene = scene;
    this.chunkLength = chunkLength;
    this.removeChunk = removeChunk;
    this.createChunk = createChunk;
  }

  recycle(chunks, nextId) {
    if (!chunks.length || chunks[0].position.z <= this.chunkLength) return nextId;
    const oldChunk = chunks.shift();
    this.scene.remove(oldChunk);
    this.removeChunk(oldChunk);
    chunks.push(
      this.createChunk(chunks[chunks.length - 1].position.z - this.chunkLength, nextId)
    );
    return nextId + 1;
  }
}
