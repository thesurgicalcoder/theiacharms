// Zero cart / zero checkout: every purchase intent goes through a WhatsApp chat.
const clean = (phone) => String(phone || '').replace(/\D/g, '');

const wa = (phone, text) => (clean(phone) ? `https://wa.me/${clean(phone)}?text=${encodeURIComponent(text)}` : '/contact');

export function productEnquiryUrl(product, phone) {
  const category = product.categoryName ? `, Category: ${product.categoryName}` : '';
  const text = product.isSoldOut
    ? `Hello THEIA CHARMS! Maine aapki website par *${product.name}* (Code: ${product.productId}${category}, Price: ₹${product.price}) dekha hai, jo abhi Sold Out dikha raha hai. Kya aap bata sakte hain ki yeh kab tak restock hoga? Stock mein aate hi please mujhe notify kar dijiyega.`
    : `Hello THEIA CHARMS! Mujhe aapka yeh product pasand aaya hai:\n• Product: ${product.name}\n• Code: ${product.productId}${product.categoryName ? `\n• Category: ${product.categoryName}` : ''}\n• Price: ₹${product.price}\n\nKya yeh abhi stock mein available hai? Please availability, delivery details aur order confirm karne ka process share karein.`;
  return wa(phone, text);
}

export const generalEnquiryUrl = (phone) =>
  wa(phone, 'Hello THEIA CHARMS! Mujhe aapki jewellery aur accessories collection ke baare mein jaankari chahiye. Please latest designs, prices aur order process share karein.');

export function contactEnquiryUrl({ name, phone, address }, whatsappPhone) {
  const text = `Hello THEIA CHARMS! Main aapse contact aur order enquiry karna chahta/chahti hoon. Meri details neeche di gayi hain:\n• Name: ${name.trim()}\n• Phone: ${phone.trim()}\n• Address: ${address.trim()}\n\nPlease mujhse jaldi contact karein.`;
  return wa(whatsappPhone, text);
}
