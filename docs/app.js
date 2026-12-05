import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Both values are public by design; Row Level Security protects the data.
const supabase = createClient(
  "https://prgurmldmadtsuylhlvg.supabase.co",
  "sb_publishable_eST_buQGvMsPnpaFY9pxNw_mNtrGXIM"
);

const $ = (id) => document.getElementById(id);
const show = (text = "") => { $("status").textContent = text; };
let user = null;
let displayName = null; // this account's claimed name

// User content is only ever inserted with textContent, never as HTML.
function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

async function loadProfile() {
  displayName = null;
  $("name").hidden = true;
  $("name").required = false;
  if (!user) return;
  const { data, error } = await supabase
    .from("profiles").select("display_name").eq("id", user.id).maybeSingle();
  if (error) return show(error.message);
  displayName = data?.display_name ?? null;
  $("name").hidden = !!displayName;
  $("name").required = !displayName;
  $("who").textContent = displayName ?? user.email;
}

async function loadMessages() {
  const { data, error } = await supabase
    .from("messages")
    .select("id, user_id, body, created_at, profiles(display_name)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return show(error.message);

  $("messages").replaceChildren(...data.map((m) => {
    const item = el("li", "list-group-item");
    item.append(
      el("strong", "", m.profiles.display_name),
      el("small", "text-muted ms-2", new Date(m.created_at).toLocaleString()),
      el("div", "", m.body)
    );
    item.lastChild.style.whiteSpace = "pre-wrap";
    if (user?.id === m.user_id) {
      const del = el("button", "btn btn-sm btn-link text-danger p-0", "Delete");
      del.onclick = async () => {
        const { error } = await supabase.from("messages").delete().eq("id", m.id);
        show(error?.message);
        loadMessages();
      };
      item.append(del);
    }
    return item;
  }));
}

$("auth-form").onsubmit = async (e) => {
  e.preventDefault();
  show();
  const credentials = { email: $("email").value, password: $("password").value };
  const { data, error } = e.submitter?.value === "signup"
    ? await supabase.auth.signUp(credentials)
    : await supabase.auth.signInWithPassword(credentials);
  if (error) return show(error.message);
  if (!data.session) return show("Check your email to confirm your account.");
  e.target.reset();
};

$("logout").onclick = () => supabase.auth.signOut();

$("post-form").onsubmit = async (e) => {
  e.preventDefault();
  const name = $("name").value.trim();
  const body = $("body").value.trim();
  if (!(displayName || name) || !body) return show("Name and message cannot be blank.");
  const button = e.submitter;
  button.disabled = true;
  // The first post claims the name; the database rejects duplicates.
  if (!displayName) {
    const { error } = await supabase.from("profiles").insert({ display_name: name });
    // 23505 = unique violation. This also happens if another tab already claimed a name.
    if (error && error.code !== "23505") {
      button.disabled = false;
      return show(error.message);
    }
    await loadProfile();
    if (!displayName) {
      button.disabled = false;
      return show("That display name is taken. Choose another.");
    }
  }
  const { error } = await supabase.from("messages").insert({ body });
  button.disabled = false;
  show(error?.message);
  if (error) return;
  $("body").value = "";
  loadMessages();
};

// Fires once on page load (restoring a saved session) and on every login/logout.
supabase.auth.onAuthStateChange((_event, session) => {
  user = session?.user ?? null;
  $("auth-form").hidden = !!user;
  $("member").hidden = !user;
  $("who").textContent = user?.email ?? "";
  // Deferred: calling Supabase inside this callback can deadlock.
  setTimeout(() => {
    loadProfile();
    loadMessages();
  }, 0);
});
