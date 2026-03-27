import { initializeApp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js";
import { 
    getFirestore, 
    collection, 
    getDocs, 
    addDoc, 
    doc, 
    updateDoc, 
    deleteDoc 
} from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";
import {
    getAuth,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCfLmGES-YP9iwWtxQZHIzECfKyzTsKZiQ",
  authDomain: "tu-finca-sonada.firebaseapp.com",
  projectId: "tu-finca-sonada",
  storageBucket: "tu-finca-sonada.firebasestorage.app",
  messagingSenderId: "262081068211",
  appId: "1:262081068211:web:8956ef17ecd4b957c904c6",
  measurementId: "G-8RB0ESWCRN"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// --- Autenticación ---
export async function loginAdmin(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
}

export async function logoutAdmin() {
    return signOut(auth);
}

export function onAuthChange(callback) {
    return onAuthStateChanged(auth, callback);
}

// --- Utilidad Anti-XSS ---
export function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
}

const defaultFincas = [
    {
        title: "Finca El Paraíso",
        price: "1,200,000,000 COP",
        location: "Antioquia, Rionegro",
        area: "1.5 Hectáreas",
        bedrooms: "4",
        images: [
            "https://images.unsplash.com/photo-1595842848030-80de14da53c0?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1494526585095-c41746248156?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1579624584205-dcb9a89c92b2?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        ],
        description: "Espectacular finca con vista a la montaña, cuenta con establos, piscina climatizada y amplias zonas verdes perfectas para el descanso en familia. Las instalaciones se encuentran en perfectas condiciones estructurales.",
        sold: false
    },
    {
        title: "Hacienda La Esperanza",
        price: "850,000,000 COP",
        location: "Eje Cafetero, Quindío",
        area: "3.2 Hectáreas",
        bedrooms: "5",
        images: [
            "https://images.unsplash.com/photo-1510798831971-661eb04b3739?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1588880331179-bc9b93a8cb65?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1600607687920-4e2a09be1587?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        ],
        description: "Tradicional hacienda cafetera adaptada para vivienda de lujo. Consta de casa principal moderna, casa de mayordomo y cultivos de café en producción.",
        sold: true
    },
    {
        title: "Villa Serenidad",
        price: "2,500,000,000 COP",
        location: "Cundinamarca, Chía",
        area: "5,000 m²",
        bedrooms: "3",
        images: [
            "https://images.unsplash.com/photo-1620242250645-5d9c0205b381?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1449844908441-8829872d2607?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1628154561081-3006bb0a0686?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1533636531393-847ef9d6c4cd?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        ],
        description: "Arquitectura moderna en medio de la naturaleza. Espacios de concepto abierto integrados con los jardines exteriores. Ideal para amantes del diseño contemporáneo.",
        sold: false
    },
    {
        title: "Rancho El Atardecer",
        price: "600,000,000 COP",
        location: "Valle del Cauca, Rozo",
        area: "2 Hectáreas",
        bedrooms: "6",
        images: [
            "https://images.unsplash.com/photo-1570792370701-a47781b0fbb3?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1518780664697-55e3ad937233?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        ],
        description: "Hermoso rancho campestre ideal para eventos o familia numerosa. Tiene una zona espectacular e incluye una piscina con kiosko para reuniones sociales enormes.\n\nManeja acabados listos y vías pavimentadas.",
        sold: false
    }
];

export async function getFincas() {
    try {
        const querySnapshot = await getDocs(collection(db, "fincas"));
        const fincas = [];
        querySnapshot.forEach((doc) => {
            fincas.push({ id: doc.id, ...doc.data() });
        });
        
        // Cargar dummy data en caso de que la BD este vacía
        if (fincas.length === 0) {
            for (const finca of defaultFincas) {
                const docRef = await addDoc(collection(db, "fincas"), finca);
                fincas.push({ id: docRef.id, ...finca });
            }
        }
        return fincas;
    } catch (e) {
        console.error("Error al obtener fincas:", e);
        return [];
    }
}

export async function addFinca(finca) {
    try {
        finca.sold = false; 
        const docRef = await addDoc(collection(db, "fincas"), finca);
        return docRef.id;
    } catch (e) {
        console.error("Error al añadir finca:", e);
        throw e;
    }
}

export async function updateFinca(id, updatedData) {
    try {
        const fincaRef = doc(db, "fincas", id);
        await updateDoc(fincaRef, updatedData);
    } catch (e) {
        console.error("Error actualizando finca:", e);
        throw e;
    }
}

export async function deleteFinca(id) {
    try {
        const fincaRef = doc(db, "fincas", id);
        await deleteDoc(fincaRef);
    } catch (e) {
        console.error("Error borrando finca:", e);
        throw e;
    }
}

export async function toggleSoldStatus(id, currentStatus) {
    try {
        const fincaRef = doc(db, "fincas", id);
        await updateDoc(fincaRef, {
            sold: !currentStatus
        });
    } catch (e) {
        console.error("Error cambiando estado:", e);
        throw e;
    }
}
