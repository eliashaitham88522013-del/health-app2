function el(id) {
  return document.getElementById(id);
}

var PKEY = "km_profile_v3";
var AKEY = "km_gemini_v3";

function dkey() {
  return "km_day_" + new Date().toISOString().slice(0, 10);
}

function getObj(k, fb) {
  try {
    var s = localStorage.getItem(k);
    return s ? JSON.parse(s) : fb;
  } catch (e) {
    return fb;
  }
}

function setObj(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
}

function getDay() {
  var d = getObj(dkey(), null);
  return d ? d : { water: 0, steps: 0, meals: [] };
}

function draw() {
  var p = getObj(PKEY, null);
  el("setupBox").className = p ? "card hide" : "card";
  el("dashBox").className = p ? "" : "hide";
  el("editBtn").className = p ? "gray-btn" : "gray-btn hide";
  if (!p) return;

  var bmr = 10 * p.w + 6.25 * p.h - 5 * p.a + (p.s === "male" ? 5 : -161);
  var tdee = bmr * p.act;
  var raw = p.g === "lose" ? tdee - 400 : (p.g === "gain" ? tdee + 300 : tdee);
  var calGoal = Math.max(p.s === "male" ? 1500 : 1200, Math.round(raw));
  var watGoal = Math.min(4500, Math.max(1500, Math.round(p.w * 35)));
  var bmi = (p.w / ((p.h / 100) * (p.h / 100))).toFixed(1);

  var d = getDay();
  var eaten = 0;
  d.meals.forEach(function (m) {
    eaten += Number(m.c) || 0;
  });

  el("helloTxt").textContent = "أهلاً " + p.n;
  el("bmiTxt").textContent = "الوزن " + p.w + " كجم • الطول " + p.h + " سم • الكتلة " + bmi;
  el("calFill").style.width = Math.min(100, (eaten / calGoal) * 100) + "%";
  el("calTxt").textContent = "السعرات: " + eaten + " / " + calGoal;
  el("waterTxt").textContent = d.water + " / " + watGoal + " مل";
  el("waterFill").style.width = Math.min(100, (d.water / watGoal) * 100) + "%";
  el("stepsTxt").textContent = d.steps + " / " + p.st + " خطوة";
  el("stepsFill").style.width = Math.min(100, (d.steps / p.st) * 100) + "%";

  var box = el("mList");
  box.innerHTML = "";
  d.meals.forEach(function (m, idx) {
    var row = document.createElement("div");
    row.className = "item";
    var sp = document.createElement("span");
    sp.textContent = m.n + " — " + m.c + " سعرة";
    var del = document.createElement("button");
    del.type = "button";
    del.className = "gray-btn";
    del.textContent = "حذف";
    del.onclick = function () {
      var c = getDay();
      c.meals.splice(idx, 1);
      setObj(dkey(), c);
      draw();
    };
    row.appendChild(sp);
    row.appendChild(del);
    box.appendChild(row);
  });
}

el("saveBtn").onclick = function () {
  var n = el("inName").value.trim();
  var w = parseFloat(el("inWeight").value);
  var h = parseFloat(el("inHeight").value);
  var a = parseInt(el("inAge").value, 10);
  var st = parseInt(el("inSteps").value, 10) || 8000;
  if (!n || isNaN(w) || isNaN(h) || isNaN(a)) {
    el("errMsg").textContent = "اكتب الاسم والوزن والطول والعمر.";
    return;
  }
  el("errMsg").textContent = "";
  setObj(PKEY, {
    n: n,
    w: w,
    h: h,
    a: a,
    s: el("inSex").value,
    act: parseFloat(el("inAct").value),
    g: el("inGoal").value,
    st: st
  });
  draw();
};

el("editBtn").onclick = function () {
  el("setupBox").className = "card";
  el("dashBox").className = "hide";
};

el("w250").onclick = function () { var d = getDay(); d.water += 250; setObj(dkey(), d); draw(); };
el("w500").onclick = function () { var d = getDay(); d.water += 500; setObj(dkey(), d); draw(); };
el("wReset").onclick = function () { var d = getDay(); d.water = 0; setObj(dkey(), d); draw(); };
el("s500").onclick = function () { var d = getDay(); d.steps += 500; setObj(dkey(), d); draw(); };
el("s1000").onclick = function () { var d = getDay(); d.steps += 1000; setObj(dkey(), d); draw(); };
el("sReset").onclick = function () { var d = getDay(); d.steps = 0; setObj(dkey(), d); draw(); };

el("sSet").onclick = function () {
  var v = parseInt(el("sCustom").value, 10);
  if (!isNaN(v) && v >= 0) {
    var d = getDay();
    d.steps = v;
    setObj(dkey(), d);
    el("sCustom").value = "";
    draw();
  }
};

el("mAdd").onclick = function () {
  var n = el("mName").value.trim();
  var c = parseInt(el("mCals").value, 10);
  if (!n || isNaN(c)) return;
  var d = getDay();
  d.meals.push({ n: n, c: c });
  setObj(dkey(), d);
  el("mName").value = "";
  el("mCals").value = "";
  draw();
};

el("aiKey").value = localStorage.getItem(AKEY) || "";
el("aiBtn").onclick = function () {
  var k = el("aiKey").value.trim();
  if (!k) {
    el("aiMsg").textContent = "الصق مفتاح Gemini API أولاً.";
    return;
  }
  localStorage.setItem(AKEY, k);
  el("aiFile").click();
};

el("aiFile").onchange = function () {
  var f = el("aiFile").files[0];
  if (!f) return;
  el("aiMsg").textContent = "جاري التحليل...";
  var im = new Image();
  var u = URL.createObjectURL(f);
  im.onload = async function () {
    try {
      var sc = Math.min(1, 1024 / Math.max(im.width, im.height));
      var cv = document.createElement("canvas");
      cv.width = Math.round(im.width * sc);
      cv.height = Math.round(im.height * sc);
      cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(u);
      var b64 = cv.toDataURL("image/jpeg", 0.8).split(",")[1];
      var apiUrl = "https://googleapis.com";
      var r = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": el("aiKey").value.trim()
        },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: "قدر اسم الوجبة بالعربية والسعرات التقريبية وأرجع JSON فقط بمفتاحين name و calories" },
              { inlineData: { mimeType: "image/jpeg", data: b64 } }
            ]
          }],
          generationConfig: { responseMimeType: "application/json" }
        })
      });
      var data = await r.json();
      if (!r.ok) throw new Error((data.error && data.error.message) || "خطأ اتصال");
      var txt = data.candidates[0].content.parts[0].text;
      var obj = JSON.parse(txt);
      var d = getDay();
      d.meals.push({ n: String(obj.name || "وجبة"), c: Math.max(1, Math.round(Number(obj.calories) || 0)) });
      setObj(dkey(), d);
      draw();
      el("aiMsg").textContent = "تمت الإضافة (تقدير تقريبي).";
    } catch (err) {
      el("aiMsg").textContent = "خطأ: " + ((err && err.message) || "تأكد من المفتاح");
    }
    el("aiFile").value = "";
  };
  im.src = u;
};

draw();
