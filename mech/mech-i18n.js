/**
 * mech-i18n.js — 让机械工具箱跟随主站语言
 *
 * 主站把语言存在 localStorage['gyp:lang']（zh / en / ja / ko）。
 * 这里读同一个键，用 mech/i18n.json 里的译文替换工具箱首页的界面文案。
 *
 * 覆盖范围：页面标题、导语、返回链接、卡片名称与一句话说明、分类小标题。
 * 暂不覆盖：计算器内部界面（16 个工具上千条标签，需单独按工具翻译）、
 *          分类筛选按钮（按钮点击逻辑绑定了中文分类值，改文案会打断筛选）。
 */
(function () {
  'use strict';

  var lang = 'zh';
  try { lang = localStorage.getItem('gyp:lang') || 'zh'; } catch (e) { /* 隐私模式下忽略 */ }
  if (lang === 'zh') return;          // 中文即页面原文，不用做事
  if (!/^(en|ja|ko)$/.test(lang)) return;

  var CHIP_MAP = { '全部': 'all', '传动选型': 'cat_drive', '力学计算': 'cat_mech' };

  function localizeChips(ui) {
    document.querySelectorAll('.cat-chip').forEach(function (chip) {
      var zh = chip.dataset.zh || chip.textContent.trim();
      var key = CHIP_MAP[zh];
      if (!key || !ui[key]) return;
      chip.dataset.zh = zh;               // 记住原文，点击时还原给原筛选逻辑
      if (chip.textContent.trim() === ui[key]) return;   // 已是目标语言，避免死循环
      if (!chip.__i18n) {
        chip.__i18n = true;
        // 捕获阶段先把中文放回去，让页面自己的筛选逻辑按中文匹配
        chip.addEventListener('click', function () { chip.textContent = chip.dataset.zh; }, true);
      }
      chip.textContent = ui[key];
    });
  }

  function localizeCards(ui, tools) {
    document.querySelectorAll('#content .card').forEach(function (card) {
      var href = card.getAttribute('href') || '';
      var id = href.split('/').pop().replace(/\.html.*$/, '');
      var tr = (tools[id] || {})[lang];
      if (!tr) return;
      var h3 = card.querySelector('h3');
      var p = card.querySelector('p');
      if (h3 && tr[0]) h3.textContent = tr[0];
      if (p && tr[1]) p.textContent = tr[1];
    });
    document.querySelectorAll('.section-title').forEach(function (el) {
      var key = el.textContent.trim();
      if (key === '传动选型' && ui.cat_drive) el.textContent = ui.cat_drive;
      else if (key === '力学计算' && ui.cat_mech) el.textContent = ui.cat_mech;
    });
  }

  function apply(T) {
    var ui = (T.ui || {})[lang] || {};
    var tools = T.tools || {};

    var h1 = document.querySelector('header h1');
    if (h1 && ui.title) h1.textContent = ui.title;
    var hp = document.querySelector('header p');
    if (hp && ui.sub) hp.textContent = ui.sub;

    document.querySelectorAll('a[href="../"]').forEach(function (a) {
      if (ui.back_home) a.textContent = ui.back_home;
    });

    var search = document.querySelector('#search');
    if (search && ui.search_ph) search.setAttribute('placeholder', ui.search_ph);

    localizeCards(ui, tools);
    localizeChips(ui);

    // 分类栏会被页面自己的 render 整体重建（连容器一起换），
    // 所以盯 body 而不是 catBar 本身，重建后立刻补翻译
    if (!document.__i18nObs) {
      document.__i18nObs = new MutationObserver(function () { localizeChips(ui); });
      document.__i18nObs.observe(document.body, { childList: true, subtree: true });
    }

    // 列表首屏才有「可用」标签，渲染后补一次
    document.querySelectorAll('.card .tag').forEach(function (tag) {
      if (tag.textContent.trim() === '可用' && ui.tag_ok) tag.textContent = ui.tag_ok;
    });

    // render() 每次筛选都会重建卡片，包一层在渲染后重新套用译文
    if (typeof window.render === 'function' && !window.__mechI18n) {
      window.__mechI18n = true;
      var orig = window.render;
      window.render = function () {
        var r = orig.apply(this, arguments);
        localizeCards(ui, tools);
        localizeChips(ui);
        document.querySelectorAll('.card .tag').forEach(function (tag) {
          if (tag.textContent.trim() === '可用' && ui.tag_ok) tag.textContent = ui.tag_ok;
        });
        return r;
      };
    }
  }

  function load() {
    fetch('i18n.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (T) { if (T) apply(T); })
      .catch(function () { /* 取不到就保持中文，不影响使用 */ });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load);
  } else {
    load();
  }
})();
