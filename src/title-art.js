// The last design and the selected view are independent. A player returning
// from an older build can see the festival painting without losing a drawing.
const TitleArt = (() => {
  const art = 'courtyard-art', view = 'courtyard-view';
  const isPng = url => typeof url === 'string' && /^data:image\/png;base64,[a-z0-9+/]+={0,2}$/i.test(url);
  function load(storage) {
    try {
      const url = storage.getItem(art);
      if (isPng(url)) return {url, personal:storage.getItem(view) === 'mine'};
    } catch { /* Private browsing can block storage. */ }
    return {url:'', personal:false};
  }
  function select(storage, personal) {
    storage.setItem(view,personal ? 'mine' : 'festival');
  }
  function place(storage, url) {
    if (!isPng(url)) throw new TypeError('The courtyard expects a PNG drawing.');
    storage.setItem(art,url);
    select(storage,true);
  }
  return {load,place,select};
})();
if (typeof module !== 'undefined') module.exports = TitleArt;
