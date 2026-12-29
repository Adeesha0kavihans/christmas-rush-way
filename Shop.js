export function renderShopGrid(container, items, createTile, selectItem) {
  container.replaceChildren();
  items.forEach((item, index) => {
    const tile = createTile(item, index);
    tile.onclick = () => selectItem(index);
    container.appendChild(tile);
  });
}
