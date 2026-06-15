document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const statusNote = $("#statusNote");

  const setStatus = (message, tone = "blue") => {
    if (!statusNote) return;
    statusNote.innerHTML = `<span class="dot" style="color: var(--${tone})"></span>${message}`;
  };

  const initTabs = () => {
    const views = {
      run: $("#runView"),
      review: $("#reviewView")
    };

    $$("[data-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        const target = button.dataset.tab;

        $$("[data-tab]").forEach((item) => {
          const active = item === button;
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-selected", String(active));
        });

        Object.entries(views).forEach(([key, view]) => {
          view?.classList.toggle("is-active", key === target);
        });

        setStatus(
          target === "run" ? "Sẵn sàng xử lý bài viết." : "Đang xem hàng chờ duyệt.",
          target === "run" ? "green" : "blue"
        );
      });
    });
  };

  const initReviewList = () => {
    const rows = $$(".review-row");
    const perPageSelect = $("#perPageSelect");
    const pageRange = $("#pageRange");
    const totalRows = $("#totalRows");
    const pageNumbers = $("#pageNumbers");
    const prevPage = $("#prevPage");
    const nextPage = $("#nextPage");
    const selectedTitle = $("#selectedTitle");
    let currentPage = 1;

    const selectReviewRow = (row, announce = true) => {
      if (!row) return;
      rows.forEach((item) => item.classList.remove("is-selected"));
      row.classList.add("is-selected");
      if (selectedTitle) selectedTitle.textContent = row.dataset.title || "";
      if (announce) setStatus("Đã chọn bài để so sánh.", "blue");
    };

    const getPerPage = () => Number(perPageSelect?.value || 5);

    const renderPagination = () => {
      if (!rows.length || !perPageSelect || !pageRange || !totalRows || !pageNumbers) return;

      const perPage = getPerPage();
      const pageCount = Math.max(1, Math.ceil(rows.length / perPage));
      currentPage = Math.min(Math.max(currentPage, 1), pageCount);
      const start = (currentPage - 1) * perPage;
      const end = Math.min(start + perPage, rows.length);

      rows.forEach((row, index) => {
        row.classList.toggle("hidden", index < start || index >= end);
      });

      pageRange.textContent = `${start + 1}-${end}`;
      totalRows.textContent = String(rows.length);
      prevPage.disabled = currentPage === 1;
      nextPage.disabled = currentPage === pageCount;

      pageNumbers.innerHTML = "";
      for (let page = 1; page <= pageCount; page += 1) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `icon-button page-number${page === currentPage ? " is-active" : ""}`;
        button.textContent = String(page);
        button.setAttribute("aria-label", `Trang ${page}`);
        button.addEventListener("click", () => {
          currentPage = page;
          renderPagination();
          setStatus(`Đang xem trang ${page}/${pageCount}.`, "blue");
        });
        pageNumbers.append(button);
      }

      const visibleRows = rows.filter((row) => !row.classList.contains("hidden"));
      const selectedIsVisible = visibleRows.some((row) => row.classList.contains("is-selected"));
      if (!selectedIsVisible) selectReviewRow(visibleRows[0], false);
    };

    rows.forEach((row) => {
      row.addEventListener("click", () => selectReviewRow(row));
      row.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectReviewRow(row);
        }
      });
    });

    $$(".row-actions .button").forEach((button) => {
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        setStatus(`Đã chọn thao tác: ${button.textContent.trim()}.`, "teal");
      });
    });

    perPageSelect?.addEventListener("change", () => {
      currentPage = 1;
      renderPagination();
      setStatus(`Đã đổi sang ${perPageSelect.value} bài mỗi trang.`, "blue");
    });

    prevPage?.addEventListener("click", () => {
      currentPage -= 1;
      renderPagination();
    });

    nextPage?.addEventListener("click", () => {
      currentPage += 1;
      renderPagination();
    });

    renderPagination();
  };

  const initActions = () => {
    $("#runBtn")?.addEventListener("click", () => {
      setStatus("Đang mô phỏng chạy SEO Agent...", "amber");
      window.setTimeout(() => setStatus("Hoàn tất 1 bài, sẵn sàng duyệt.", "green"), 700);
    });

    $("#fetchBtn")?.addEventListener("click", () => {
      setStatus("Đã tải danh sách mẫu từ WordPress.", "blue");
    });

    $("#reloadBtn")?.addEventListener("click", () => {
      setStatus("Danh sách duyệt đã được làm mới.", "blue");
    });

    $("#approveAllBtn")?.addEventListener("click", () => {
      setStatus("Đã gửi lệnh duyệt hàng loạt mẫu.", "green");
    });
  };

  const initEditor = () => {
    const article = $("#reviewSeoArticle");
    const editButton = $("#editModeBtn");
    const saveButton = $("#saveEditorBtn");
    const editorShell = $("#editorShell");
    const editorSource = $("#reviewSeoEditor");
    const editorNote = $("#editorNote");
    const draftKey = "seo-agent-review-draft";
    let editorInstance = null;
    let fallbackMode = false;
    const storage = {
      get() {
        try {
          return window.localStorage.getItem(draftKey);
        } catch {
          return "";
        }
      },
      set(value) {
        try {
          window.localStorage.setItem(draftKey, value);
          return true;
        } catch {
          return false;
        }
      }
    };

    if (!article || !editButton || !saveButton || !editorShell || !editorSource) return;

    const savedDraft = storage.get();
    if (savedDraft) {
      article.innerHTML = savedDraft;
      if (editorNote) editorNote.textContent = "Đã khôi phục nháp chỉnh sửa trên máy này.";
    }

    const saveDraft = (html) => {
      const saved = storage.set(html);
      if (editorNote) {
        editorNote.textContent = saved
          ? "Đã cập nhật nháp. Bản xem trước bên dưới đã đồng bộ."
          : "Trình duyệt đang chặn lưu nháp localStorage.";
      }
      setStatus(saved ? "Đã lưu nháp nội dung sau SEO." : "Không thể lưu nháp trên trình duyệt này.", saved ? "green" : "amber");
      return saved;
    };

    const getEditorContent = () => {
      if (editorInstance) return editorInstance.getContent();
      return article.innerHTML;
    };

    const syncPreview = () => {
      const html = getEditorContent();
      article.innerHTML = html;
      saveDraft(html);
    };

    const contentStyle = `
      body {
        color: #24313a;
        font-family: Aptos, "Segoe UI", "Noto Sans", system-ui, sans-serif;
        font-size: 15px;
        line-height: 1.65;
        padding: 18px 22px;
      }
      p { margin: 0 0 16px; }
      h2 {
        margin: 28px 0 12px;
        padding-left: 12px;
        border-left: 4px solid #0477bf;
        font-size: 20px;
        line-height: 1.32;
      }
      h3 { margin: 22px 0 10px; font-size: 17px; }
      a { color: #0477bf; }
      .toc-box {
        max-width: 520px;
        margin: 0 0 24px;
        padding: 18px 20px;
        border: 1px solid #d4e3ec;
        border-radius: 6px;
        background: #f5fbff;
      }
      .lead { font-weight: 750; font-style: italic; }
    `;

    const initTinyMce = async () => {
      if (editorInstance) return editorInstance;
      if (!window.tinymce) return null;

      editorSource.value = article.innerHTML;
      const editors = await window.tinymce.init({
        target: editorSource,
        base_url: "https://cdnjs.cloudflare.com/ajax/libs/tinymce/8.1.2",
        suffix: ".min",
        license_key: "gpl",
        height: 620,
        menubar: false,
        branding: false,
        promotion: false,
        browser_spellcheck: true,
        contextmenu: "link table",
        convert_urls: false,
        plugins: "link lists table code preview searchreplace visualblocks wordcount autoresize quickbars",
        toolbar: "undo redo | blocks | bold italic underline strikethrough | bullist numlist blockquote | alignleft aligncenter alignright | link unlink | table | removeformat | code preview",
        quickbars_selection_toolbar: "bold italic | quicklink | h2 h3 blockquote",
        quickbars_insert_toolbar: "quicktable",
        block_formats: "Paragraph=p; Heading 2=h2; Heading 3=h3; Heading 4=h4",
        link_context_toolbar: true,
        link_title: false,
        link_list: [
          { title: "Case study Digital Logistics", value: "/case-study/digital-logistics/" },
          { title: "Dịch vụ AI Transformation", value: "/services/ai-transformation/" },
          { title: "Tin tức FPT Japan", value: "/news/fpt-japan/" },
          { title: "Liên hệ tư vấn", value: "/contact/" }
        ],
        style_formats: [
          { title: "Đoạn thường", block: "p" },
          { title: "Heading 2", block: "h2" },
          { title: "Heading 3", block: "h3" },
          { title: "Lead paragraph", block: "p", classes: "lead" }
        ],
        content_style: contentStyle,
        setup(editor) {
          editor.on("change keyup undo redo", () => {
            article.innerHTML = editor.getContent();
          });
        }
      });

      editorInstance = editors[0];
      return editorInstance;
    };

    const setFallbackMode = (enabled) => {
      article.contentEditable = String(enabled);
      article.classList.toggle("is-fallback-editing", enabled);
      saveButton.hidden = !enabled;
      editButton.textContent = enabled ? "Xem trước" : "Mở editor";
      editButton.classList.toggle("primary", enabled);
      if (enabled) {
        fallbackMode = true;
        article.focus();
        setStatus("Không tải được TinyMCE, đang dùng chế độ edit dự phòng.", "amber");
      } else {
        fallbackMode = false;
        syncPreview();
        setStatus("Đã quay lại bản xem trước.", "green");
      }
    };

    const setEditMode = async (enabled) => {
      if (!enabled) {
        editorShell.hidden = true;
        article.closest(".scroll-area").hidden = false;
        saveButton.hidden = true;
        editButton.textContent = "Mở editor";
        editButton.classList.remove("primary");
        syncPreview();
        return;
      }

      editButton.disabled = true;
      setStatus("Đang mở trình soạn thảo kiểu WordPress...", "blue");
      const editor = await initTinyMce();
      editButton.disabled = false;

      if (editor) {
        editorShell.hidden = false;
        article.closest(".scroll-area").hidden = true;
        saveButton.hidden = false;
        editButton.textContent = "Xem trước";
        editButton.classList.add("primary");
        editor.setContent(article.innerHTML);
        editor.focus();
        if (editorNote) {
          editorNote.textContent = "Bôi đen chữ để hiện toolbar nổi, chọn Quick Link để gắn liên kết nội bộ; dropdown Paragraph dùng để đổi H2/H3.";
        }
        setStatus("Đã mở editor Visual. Có thể bôi đen text để gắn link nội bộ.", "blue");
      } else {
        setFallbackMode(true);
      }
    };

    editButton.addEventListener("click", () => {
      const editing = !editorShell.hidden || fallbackMode;
      setEditMode(!editing);
    });

    saveButton.addEventListener("click", () => {
      syncPreview();
    });
  };

  initTabs();
  initReviewList();
  initActions();
  initEditor();
});
