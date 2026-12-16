# Gradatsiya import formati

TikuvCAD ilovasidagi **Gradatsiya 42–54** paneli bitta JSON fayl qabul qiladi. Fayl o‘lchov birligi sifatida santimetrdan foydalanadi.

## Tuzilishi

```json
{
  "document": {
    "schema": "tikuvcad.pattern",
    "version": "1.0.0",
    "units": "cm",
    "meta": {
      "name": "Old bo‘lak",
      "baseSize": 48
    },
    "revision": 0,
    "parts": [
      {
        "id": "front",
        "name": "Old bo‘lak",
        "quantity": 1,
        "cutOnFold": false,
        "material": "Asosiy mato",
        "allowance": 1,
        "grainline": null,
        "notches": [],
        "contour": [
          {
            "id": "seg-front-top",
            "type": "line",
            "a": {"x": 0, "y": 0},
            "b": {"x": 20, "y": 0}
          },
          {
            "id": "seg-front-side",
            "type": "line",
            "a": {"x": 20, "y": 0},
            "b": {"x": 20, "y": 40}
          },
          {
            "id": "seg-front-bottom",
            "type": "line",
            "a": {"x": 20, "y": 40},
            "b": {"x": 0, "y": 40}
          },
          {
            "id": "seg-front-fold",
            "type": "line",
            "a": {"x": 0, "y": 40},
            "b": {"x": 0, "y": 0}
          }
        ],
        "internal": []
      }
    ]
  },
  "rules": {
    "seg-front-top.a": {"dxPerSize": 0, "dyPerSize": 0},
    "seg-front-top.b": {"dxPerSize": 0.2, "dyPerSize": 0},
    "seg-front-side.a": {"dxPerSize": 0.2, "dyPerSize": 0},
    "seg-front-side.b": {"dxPerSize": 0.2, "dyPerSize": 0.3},
    "seg-front-bottom.a": {"dxPerSize": 0.2, "dyPerSize": 0.3},
    "seg-front-bottom.b": {"dxPerSize": 0, "dyPerSize": 0.3},
    "seg-front-fold.a": {"dxPerSize": 0, "dyPerSize": 0.3},
    "seg-front-fold.b": {"dxPerSize": 0, "dyPerSize": 0}
  }
}
```

## Nuqta qoidalari

- Har bir kontur segmenti uchun uning ID siga mos `<segment-id>.a` va `<segment-id>.b` qoidalari shart.
- Kubik egri chiziq uchun `.c1` va `.c2` qoidalari ham shart.
- Tanda ipi bo‘lsa, `grainline.a` va `grainline.b` qoidalari ham beriladi.
- Kertiklar uchun `<notch-id>.at` qoidalari beriladi.
- `dxPerSize` va `dyPerSize` — har bir 2 razmerlik qadam uchun santimetrdagi siljish. Masalan, 48 dan 52 ga o‘tish ikki qadam hisoblanadi.

## Muhim

Yuqoridagi raqamlar faqat import formatini ko‘rsatish uchun sun’iy sinov qiymatlaridir. Ularni ishlab chiqarish andozasida ishlatmang. Har bir kiyim modeli uchun konstruktor yoki texnolog tasdiqlagan gradatsiya qoidalari kiritilishi kerak. Dastur qoida yo‘q nuqtalarni avtomatik taxmin qilmaydi.
