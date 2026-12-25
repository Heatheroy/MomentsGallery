(() => {
  'use strict';

  // Check the actual file header. Phones and drag-and-drop can omit the MIME type.
  function raster(buf) {
    const b = new Uint8Array(buf), s = String.fromCharCode(...b);
    return b[0] === 255 && b[1] === 216 && b[2] === 255 ||
      b[0] === 137 && s.slice(1, 4) === 'PNG' ||
      /^(GIF8[79]a|BM|II\x2a\0|MM\0\x2a|\xff\x0a)/.test(s) ||
      s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP' ||
      s.slice(4, 8) === 'ftyp' && /avif|avis|heic|heix|hevc|hevx|heif|mif1|msf1|jxl /.test(s.slice(8)) ||
      s.slice(4, 8) === 'JXL ';
  }

  async function photo(file) {
    if (!file?.size) throw Error('照片是空的，请换一张。');
    if (file.size > 32 * 1024 * 1024) throw Error('单张照片不能超过 32 MB。');
    let header;
    try { header = await file.slice(0, 64).arrayBuffer(); }
    catch { throw Error('无法读取照片，请重新选择本地文件。'); }
    if (/svg|html|xml/i.test(file.type) || !raster(header)) {
      throw Error('请选择 JPG、PNG、WebP 等照片文件。');
    }
    const image = new Image();
    const url = URL.createObjectURL(file);
    const canvas = document.createElement('canvas');
    let timer;
    try {
      // Modern image decoders apply EXIF orientation before exposing natural dimensions.
      await new Promise((resolve, reject) => {
        timer = setTimeout(() => reject(Error('读取照片超时，请先缩小照片。')), 25000);
        image.onload = resolve;
        image.onerror = () => reject(Error('浏览器无法解码这张照片，请转为 JPG 或 PNG。'));
        image.src = url;
      });
      const width = image.naturalWidth, height = image.naturalHeight;
      if (!width || !height) throw Error('无法获取照片尺寸。');
      if (width * height > 64000000) throw Error('照片超过 6400 万像素，请先缩小。');
      const scale = Math.min(1, 1800 / Math.max(width, height));
      const w = canvas.width = Math.max(1, Math.round(width * scale));
      const h = canvas.height = Math.max(1, Math.round(height * scale));
      try {
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, w, h);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image, 0, 0, w, h);
        // Re-encode pixels only, so EXIF, GPS and camera metadata stay out of the gift.
        const src = canvas.toDataURL('image/jpeg', .94);
        if (!src.startsWith('data:image/jpeg;base64,')) throw Error();
        return { src, w, h };
      } catch { throw Error('照片处理失败，请缩小照片后重试。'); }
    } finally {
      clearTimeout(timer);
      image.onload = image.onerror = null;
      image.removeAttribute('src');
      URL.revokeObjectURL(url);
      canvas.width = canvas.height = 0;
    }
  }

  const unavailable = '浏览器无法打开本地画匣，请检查存储设置。';
  let connection;
  async function openDB() {
    if (connection) return connection;
    let request;
    try { request = indexedDB.open('memorygift-collage', 1); }
    catch { throw Error(unavailable); }
    connection = new Promise((resolve, reject) => {
      let expired = false;
      const fail = msg => {
        if (expired) return;
        expired = true;
        clearTimeout(timer);
        connection = null;
        reject(Error(msg));
      };
      const timer = setTimeout(() => fail('本地画匣打开超时，请关闭其他画匣页面后重试。'), 12000);
      request.onerror = () => fail(unavailable);
      request.onblocked = () => fail('请关闭其他画匣页面后再打开草稿。');
      request.onupgradeneeded = () => {
        if (expired) return request.transaction.abort();
        request.result.createObjectStore('drafts', { keyPath: 'id' });
        request.result.createObjectStore('covers', { keyPath: 'id' });
      };
      request.onsuccess = () => {
        clearTimeout(timer);
        const db = request.result;
        if (expired) return db.close();
        db.onversionchange = db.onclose = () => {
          connection = null;
          db.close();
        };
        resolve(db);
      };
    });
    return connection;
  }

  // Update both stores in one transaction. Loading the shelf never decodes all photos.
  async function transact(store, action) {
    const db = await openDB();
    const write = !store;
    const reason = write ? '无法写入草稿，请检查浏览器可用空间。' : '无法读取草稿，请重新打开画匣。';
    return new Promise((resolve, reject) => {
      let tx, result, cause, timer;
      function fail() {
        clearTimeout(timer);
        const err = cause || tx?.error;
        reject(Error(err?.name === 'QuotaExceededError' ? '本地空间不足，请腾出空间后再保存。' : reason));
      }
      try {
        tx = db.transaction(store || ['drafts', 'covers'], write ? 'readwrite' : 'readonly');
        tx.onerror = event => { cause = event.target.error; };
        tx.onabort = fail;
        tx.oncomplete = () => { clearTimeout(timer); resolve(result?.result); };
        timer = setTimeout(() => {
          try { tx.abort(); } catch {}
          reject(Error('本地画匣响应超时，请重试。'));
        }, 30000);
        result = action(tx);
      } catch (error) {
        cause = error;
        try { tx?.abort(); } catch {}
        fail();
      }
    });
  }

  function save(record) {
    return transact(null, tx => {
      const { id, title, at, thumb } = record;
      tx.objectStore('drafts').put(record);
      return tx.objectStore('covers').put({ id, title, at, thumb });
    });
  }
  function read(id) {
    return transact('drafts', tx => tx.objectStore('drafts').get(id));
  }
  async function list() {
    const records = await transact('covers', tx => tx.objectStore('covers').getAll());
    return records.sort((a, b) => b.at - a.at);
  }
  function remove(id) {
    return transact(null, tx => {
      tx.objectStore('drafts').delete(id);
      return tx.objectStore('covers').delete(id);
    });
  }
  function name(title) {
    const clean = String(title ?? '').replace(/[\\/:*?"<>|\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, ' ').trim();
    const value = Array.from(clean).slice(0, 50).join('').replace(/[.\s]+$/, '') || '拾光手帐';
    return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(value) ? '_' + value : value;
  }
  function download(blob, filename) {
    if (!blob?.size) throw Error('文件生成失败，请重新导出。');
    const anchor = document.createElement('a');
    try {
      anchor.download = filename;
      anchor.href = URL.createObjectURL(blob);
      document.body.append(anchor);
      anchor.click();
    } catch { throw Error('无法下载，请使用浏览器打开后重试。'); }
    finally {
      anchor.remove();
      if (anchor.href) setTimeout(() => URL.revokeObjectURL(anchor.href), 60000);
    }
  }
  window.AlbumIO = { photo, save, read, list, remove, download, name };
})();
