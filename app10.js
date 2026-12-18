const $ = id => document.getElementById(id);
const cache = new Map();
let current = 1, total = 0, failed = 1, loading = false;

async function load(page) {
    if (loading || page < 1) return;
    loading = true;
    failed = page;
    $("prev").disabled = $("next").disabled = true;
    $("retry").hidden = true;
    $("status").textContent = "Загрузка...";

    try {
        const url = `https://api.spaceflightnewsapi.net/v4/articles/?limit=6&offset=${(page - 1) * 6}`;
        const cached = cache.has(page);

        if (!cached) {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            cache.set(page, await res.json());
        }

        const data = cache.get(page);
        total = data.count;
        current = page;
        $("news").replaceChildren();

        for (const item of data.results) {
            const card = document.createElement("article");
            const title = document.createElement("h3");
            const text = document.createElement("p");
            title.textContent = item.title;
            text.textContent = item.summary;
            card.append(title, text);
            $("news").append(card);
        }

        $("page").textContent = current;
        $("status").textContent = cached ? "Из кэша" : "С сервера";
    } catch (error) {
        $("status").textContent = `Ошибка: ${error.message}`;
        $("retry").hidden = false;
    } finally {
        loading = false;
        $("prev").disabled = current <= 1;
        $("next").disabled = current * 6 >= total;
    }
}

$("prev").onclick = () => load(current - 1);
$("next").onclick = () => load(current + 1);
$("retry").onclick = () => load(failed);
load(1);

$("form").onsubmit = async event => {
    event.preventDefault();
    if ($("send").disabled) return;

    const name = $("name").value.trim();
    const body = $("comment").value.trim();
    if (!name || !body) {
        $("message").textContent = "Заполните оба поля.";
        return;
    }

    $("send").disabled = true;
    $("message").textContent = "Отправка...";

    try {
        const res = await fetch("https://dummyjson.com/comments/add", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ body, postId: 1, userId: 1 })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = await res.json();
        const card = document.createElement("article");
        const author = document.createElement("strong");
        const text = document.createElement("p");
        author.textContent = name;
        text.textContent = data.body;
        card.append(author, text);
        $("comments").prepend(card);
        $("form").reset();
        $("message").textContent = "Комментарий добавлен.";
    } catch (error) {
        $("message").textContent = `Ошибка: ${error.message}`;
    } finally {
        $("send").disabled = false;
    }
};
