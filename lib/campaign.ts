export const campaign = {
    name: "Calengato",
    year: 2027,
    price: 120,
    shippingOriginPostalCode: "22231-040",
    stock: 200,
    demo: true,
};
export const months = [
    "Capa",
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro",
    "Contracapa",
];
export const art = (page: number) =>
    `/assets/calendar/page-${String(page).padStart(2, "0")}.jpg`;
export const money = (value: number) =>
    value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const pickupPoints = [
    "Centro — exemplo",
    "Maracanã — exemplo",
    "Zona Sul — exemplo",
];
export const groups = [
    "classifigatosrj",
    "gatosdocampodesantana",
    "felinos.maracana",
    "fla.gato",
];
