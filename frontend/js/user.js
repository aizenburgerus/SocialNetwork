const token =
    localStorage.getItem("token");

const params =
    new URLSearchParams(
        window.location.search
    );

const userId =
    params.get("id");

const postsContainer =
    document.getElementById(
        "postsContainer"
    );

async function loadUser() {

    try {

        const response =
            await fetch(
                `http://127.0.0.1:5002/users/${userId}`,
                {
                    headers: {
                        Authorization: token
                            ? (token.startsWith("Bearer ") ? token : `Bearer ${token}`)
                            : ""
                    }
                }
            );

        const user =
            await response.json();

        if (!response.ok) {
            throw new Error(user.message || `Ошибка HTTP ${response.status}`);
        }

        followBtn.dataset.following = String(Boolean(user.is_following));
        followBtn.textContent = user.is_following ? "Отписаться" : "Подписаться";

        document.getElementById(
            "username"
        ).innerText =
            user.username;

        document.getElementById(
            "bio"
        ).innerText =
            user.bio || "Нет описания";

        document.getElementById(
            "followers"
        ).innerText =
            user.followers;

        document.getElementById(
            "following"
        ).innerText =
            user.following;

        if (user.avatar) {

            document.getElementById(
                "avatar"
            ).src =
                `http://127.0.0.1:5002${user.avatar}`;
        }

    } catch (error) {

        console.log(error);
    }
}

async function loadPosts() {

    try {

        const response =
            await fetch(
                "http://127.0.0.1:5003/posts"
            );

        const posts =
            await response.json();

        postsContainer.innerHTML = "";

        posts
            .filter(
                post =>
                    post.user_id ==
                    userId
            )
            .forEach(post => {

                const card =
                    document.createElement(
                        "div"
                    );

                card.className =
                    "bg-white rounded-2xl shadow p-6";

                card.innerHTML = `
                    <h3 class="font-bold">
                        ${post.username}
                    </h3>

                    <p class="mt-2">
                        ${post.content}
                    </p>
                `;

                postsContainer.appendChild(
                    card
                );
            });

    } catch (error) {

        console.log(error);
    }
}

document
.getElementById("followBtn")
.addEventListener(
    "click",
    async () => {

        try {

            const isFollowing = followBtn.dataset.following === "true";
            const response = await fetch(
                `http://127.0.0.1:5002/users/${userId}/follow`,
                {
                    method: isFollowing ? "DELETE" : "POST",
                    headers: {
                        Authorization: token.startsWith("Bearer ") ? token : `Bearer ${token}`
                    }
                }
            );

            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.message || `Ошибка HTTP ${response.status}`);

            await loadUser();

        } catch (error) {

            console.error(error);
            alert(error.message || "Не удалось изменить подписку");
        }
    }
);

document
.getElementById("messageBtn")
.addEventListener(
    "click",
    async () => {

        try {
            const response = await fetch(
                `http://127.0.0.1:5004/messages/dialog/${userId}`,
                {
                    method: "POST",
                    headers: {
                        Authorization: token.startsWith("Bearer ") ? token : `Bearer ${token}`
                    }
                }
            );

            const dialog = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(dialog.message || `Ошибка HTTP ${response.status}`);
            }
            if (!dialog.id) throw new Error("Сервер не вернул ID диалога");

            window.location.href = `chat.html?dialog=${dialog.id}`;
        } catch (error) {
            console.error(error);
            alert(error.message || "Не удалось открыть диалог");
        }
    }
);

loadUser();
loadPosts();