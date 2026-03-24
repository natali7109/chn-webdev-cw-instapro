import { goToPage } from "../index.js";
import { renderHeaderComponent } from "./header-component.js";
import { addPost, uploadImage } from "../api.js";
import { POSTS_PAGE, AUTH_PAGE } from "../routes.js";

function getToken() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  if (user.token) {
    return `Bearer ${user.token}`;
  }
  return undefined;
}

export function renderAddPostPageComponent({ appEl }) {
  let imageUrl = null;
  let isUploading = false;

  const render = () => {
    console.log("Рендер формы, imageUrl:", imageUrl);

    const appHtml = `
      <div class="page-container">
        <div class="header-container"></div>
        <div class="add-post-form">
          <h2>Добавить новый пост</h2>
          <textarea id="post-description" placeholder="Описание..." rows="4"></textarea>
          <div id="image-upload-container"></div>
          <div id="image-preview-container">
            ${
              imageUrl
                ? `<img src="${imageUrl}" class="preview-image" style="max-width:100%; margin-top:10px;">`
                : '<p style="color: gray; margin-top: 10px;">Изображение не выбрано</p>'
            }
          </div>
          <div>
            <button id="submit-post-button" ${isUploading ? "disabled" : ""}>
              ${isUploading ? "Загрузка..." : "Опубликовать"}
            </button>
            <button id="cancel-button">Отмена</button>
          </div>
        </div>
      </div>
    `;

    appEl.innerHTML = appHtml;

    renderHeaderComponent({
      element: document.querySelector(".header-container"),
    });

    const uploadContainer = document.getElementById("image-upload-container");
    if (uploadContainer) {
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "image/*";
      fileInput.style.display = "none";

      const uploadBtn = document.createElement("button");
      uploadBtn.textContent = "Выбрать изображение";
      uploadBtn.style.cssText =
        "margin: 10px 0; padding: 8px 16px; cursor: pointer;";

      uploadContainer.appendChild(uploadBtn);
      uploadContainer.appendChild(fileInput);

      uploadBtn.onclick = () => {
        fileInput.click();
      };

      fileInput.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        console.log("Начинаем загрузку файла:", file.name, file.size);

        isUploading = true;
        render();

        try {
          const result = await uploadImage({ file });
          console.log("Результат загрузки:", result);
          imageUrl = result.fileUrl || result.imageUrl;
          console.log("Сохранен imageUrl:", imageUrl);
        } catch (error) {
          console.error("Ошибка загрузки:", error);
          alert("Не удалось загрузить изображение: " + error.message);
          imageUrl = null;
        } finally {
          isUploading = false;
          console.log("Загрузка завершена, кнопка активна");
          render();
        }
      };
    }

    const submitButton = document.getElementById("submit-post-button");
    if (submitButton) {
      submitButton.onclick = async () => {
        const description = document
          .getElementById("post-description")
          ?.value.trim();

        console.log("Проверка перед отправкой:", { description, imageUrl });

        if (!description) {
          alert("Введите описание поста");
          return;
        }

        if (!imageUrl) {
          alert("Выберите изображение для поста");
          return;
        }

        const token = getToken();
        console.log("Токен:", token ? "есть" : "нет");

        if (!token) {
          alert("Необходимо авторизоваться");
          goToPage(AUTH_PAGE);
          return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Публикация...";

        try {
          console.log("Отправляем пост:", { description, imageUrl });
          await addPost({ token, description, imageUrl });
          console.log("Пост успешно добавлен!");
          goToPage(POSTS_PAGE);
        } catch (error) {
          console.error("Ошибка публикации:", error);
          alert("Не удалось опубликовать пост: " + error.message);
          submitButton.disabled = false;
          submitButton.textContent = "Опубликовать";
        }
      };
    }

    const cancelButton = document.getElementById("cancel-button");
    if (cancelButton) {
      cancelButton.onclick = () => {
        goToPage(POSTS_PAGE);
      };
    }
  };

  render();
}
