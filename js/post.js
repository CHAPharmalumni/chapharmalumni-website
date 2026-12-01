'use strict';
// 글 보기 화면. 주소 예: post.html?id=p-event-launch
(async function () {
  const id = UI.param('id');
  const el = document.getElementById('post');
  const post = id && await Store.getPost(id);
  if (!post) { el.innerHTML = '<p class="board-empty">글을 찾지 못했습니다. 지워졌거나 주소가 잘못되었습니다.</p>'; document.querySelector('.post-actions .editor-only')?.remove(); return; }

  // 갤러리에서 들어오면(view=photos) 본문 없이 사진만 보여 주고, 목록·위치 표시도 갤러리로 한다(2026-12-01).
  const photosOnly = UI.param('view') === 'photos' && post.images?.length > 0;
  const b = photosOnly ? UI.board('gallery') : UI.board(post.board);
  const list = `board.html?g=${b.group}&b=${b.id}`;
  document.title = `${post.title} | ${SITE.name}`;
  document.body.dataset.page = b.group;
  UI.markNav(`board.html?g=${b.group}`);
  document.getElementById('breadcrumb').innerHTML = `<a href="board.html?g=${b.group}">${UI.esc(SITE.groups[b.group].name)}</a><span>›</span><a href="${list}">${UI.esc(b.name)}</a>`;
  document.getElementById('back-link').href = list;
  document.getElementById('edit-link').href = `write.html?id=${encodeURIComponent(post.id)}`;

  // 작성 · 수정한 사람의 직함을 보인다(2026-11-27 부회장 결정). 이메일은 저장 서비스에서 막혀 있어 화면에 오지 않는다.
  const by = role => role ? ` ${UI.esc(role)}` : '';
  const edited = post.updatedByRole ? `<span>수정${by(post.updatedByRole)} · ${UI.formatDate(post.updatedAt)}</span>` : '';
  el.innerHTML = `<header class="post-head"><span class="tag">${UI.esc(b.name)}</span><h1>${UI.esc(post.title)}</h1><p class="post-meta"><span>작성${by(post.authorRole)} · ${UI.formatDate(post.createdAt)}</span>${edited}</p></header>
    ${photosOnly ? '' : `<div class="post-body">${UI.renderBody(post.body)}</div>`}
    ${!photosOnly && post.files?.length ? `<section class="post-files" aria-label="첨부파일"><h2>첨부파일 ${post.files.length}</h2><ul>${post.files.map(f => `<li><a href="${UI.esc(Store.fileUrl(f))}" download><svg><use href="#i-clip"/></svg><span>${UI.esc(f.name)}</span></a><small>${f.size >= 1048576 ? (f.size / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(f.size / 1024)) + 'KB'}</small></li>`).join('')}</ul></section>` : ''}
    ${post.images?.length ? gallery(post.images) : ''}
    ${photosOnly && post.board !== 'gallery' ? `<p class="pg-fulllink"><a href="post.html?id=${encodeURIComponent(post.id)}">글 전체 보기 ›</a></p>` : ''}`;
  if (photosOnly) el.classList.add('is-photos-only');
  if (post.images?.length > 1) bindGallery(el.querySelector('.post-gallery'), post.images);


  // 사진이 여러 장이면 큰 사진 한 장과 그 아래 작은 사진 목록으로 보여 준다(2026-12-01). 큰 사진을 누르면 원본이 새 창에 열린다.
  function gallery(images) {
    const main = `<figure class="pg-main"><a href="${UI.esc(images[0])}" target="_blank" rel="noopener" class="pg-open"><img src="${UI.esc(images[0])}" alt="사진 1"></a>${images.length > 1 ? `<button type="button" class="pg-arrow pg-prev" aria-label="이전 사진">‹</button><button type="button" class="pg-arrow pg-next" aria-label="다음 사진">›</button><figcaption class="pg-count">1 / ${images.length}</figcaption>` : ''}</figure>`;
    if (images.length === 1) return `<section class="post-gallery is-single" aria-label="사진">${main}</section>`;
    const thumbs = images.map((src, i) => `<button type="button" class="pg-thumb" data-i="${i}" aria-label="${i + 1}번째 사진"${i === 0 ? ' aria-current="true"' : ''}><img src="${UI.esc(src)}" alt="" loading="lazy"></button>`).join('');
    return `<section class="post-gallery" aria-label="사진 ${images.length}장">${main}<div class="pg-thumbs">${thumbs}</div></section>`;
  }
  function bindGallery(box, images) {
    let cur = 0;
    const img = box.querySelector('.pg-main img'), link = box.querySelector('.pg-open'), count = box.querySelector('.pg-count');
    const thumbs = [...box.querySelectorAll('.pg-thumb')];
    const show = n => {
      cur = (n + images.length) % images.length;
      img.src = images[cur]; img.alt = `사진 ${cur + 1}`; link.href = images[cur];
      count.textContent = `${cur + 1} / ${images.length}`;
      thumbs.forEach((t, i) => t.toggleAttribute('aria-current', i === cur));
      thumbs[cur].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    };
    box.querySelector('.pg-prev').addEventListener('click', () => show(cur - 1));
    box.querySelector('.pg-next').addEventListener('click', () => show(cur + 1));
    thumbs.forEach((t, i) => t.addEventListener('click', () => show(i)));
    box.tabIndex = 0;
    box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
    // 휴대폰: 큰 사진을 옆으로 밀면 다음 · 이전 사진
    let x0 = null;
    const main = box.querySelector('.pg-main');
    main.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    main.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) show(dx < 0 ? cur + 1 : cur - 1); });
  }

  document.getElementById('delete-button').addEventListener('click', async () => {
    if (!confirm(`「${post.title}」 글을 지울까요?\n사진 및 첨부파일도 함께 삭제됩니다. 지운 글은 되살릴 수 없습니다.`)) return;
    try { await Store.deletePost(post); location.href = list; }
    catch (e) { alert(e.message); if (!(await Store.getPost(post.id))) location.href = list; }
  });
})();
