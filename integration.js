// Funciones de integración numérica

/**
 * Evalúa una función matemática en un punto x
 * @param {string} funcStr - Función como string (ej: "x^2", "sin(x)")
 * @param {number} x - Valor de x donde evaluar
 * @returns {number} - Resultado de la evaluación
 */
function evaluateFunction(funcStr, x) {
    try {
        // Crear un scope con x definido y funciones matemáticas
        const scope = {
            x: x,
            sin: math.sin,
            cos: math.cos,
            tan: math.tan,
            exp: math.exp,
            log: math.log,
            sqrt: math.sqrt,
            abs: math.abs,
            pow: math.pow,
            pi: math.pi,
            e: math.e
        };
        
        // Compilar y evaluar la expresión (math.js maneja ^ directamente)
        const compiled = math.compile(funcStr);
        const result = compiled.evaluate(scope);
        
        if (!isFinite(result) || isNaN(result)) {
            throw new Error(`La función no está definida en x = ${x}`);
        }
        
        return result;
    } catch (error) {
        throw new Error(`Error al evaluar la función en x = ${x}: ${error.message}`);
    }
}

/**
 * Regla del Trapecio Simple
 * Aproxima ∫[a,b] f(x)dx ≈ (b-a)/2 * [f(a) + f(b)]
 */
function trapecioSimple(funcStr, a, b) {
    const fa = evaluateFunction(funcStr, a);
    const fb = evaluateFunction(funcStr, b);
    return ((b - a) / 2) * (fa + fb);
}

/**
 * Regla del Trapecio Compuesta
 * Divide el intervalo en n subintervalos y aplica trapecio en cada uno
 * ∫[a,b] f(x)dx ≈ h/2 * [f(a) + 2∑f(xi) + f(b)]
 * donde h = (b-a)/n
 */
function trapecioCompuesta(funcStr, a, b, n) {
    const h = (b - a) / n;
    let suma = 0;
    
    // f(a)
    suma += evaluateFunction(funcStr, a);
    
    // 2 * sumatoria de f(xi) para i = 1 hasta n-1
    for (let i = 1; i < n; i++) {
        const xi = a + i * h;
        suma += 2 * evaluateFunction(funcStr, xi);
    }
    
    // f(b)
    suma += evaluateFunction(funcStr, b);
    
    return (h / 2) * suma;
}

/**
 * Regla de Simpson Simple (1/3)
 * Requiere 3 puntos: a, (a+b)/2, b
 * ∫[a,b] f(x)dx ≈ (b-a)/6 * [f(a) + 4f((a+b)/2) + f(b)]
 */
function simpsonSimple(funcStr, a, b) {
    const h = (b - a) / 2;
    const fa = evaluateFunction(funcStr, a);
    const fm = evaluateFunction(funcStr, (a + b) / 2);
    const fb = evaluateFunction(funcStr, b);
    
    return (h / 3) * (fa + 4 * fm + fb);
}

/**
 * Regla de Simpson Compuesta (1/3)
 * Divide el intervalo en n subintervalos (n debe ser par)
 * ∫[a,b] f(x)dx ≈ h/3 * [f(a) + 4∑f(x_impar) + 2∑f(x_par) + f(b)]
 * donde h = (b-a)/n
 */
function simpsonCompuesta(funcStr, a, b, n) {
    if (n % 2 !== 0) {
        throw new Error('Para la regla de Simpson compuesta, n debe ser un número par');
    }
    
    const h = (b - a) / n;
    let suma = 0;
    
    // f(a)
    suma += evaluateFunction(funcStr, a);
    
    // Suma de términos impares (multiplicados por 4)
    for (let i = 1; i < n; i += 2) {
        const xi = a + i * h;
        suma += 4 * evaluateFunction(funcStr, xi);
    }
    
    // Suma de términos pares (multiplicados por 2)
    for (let i = 2; i < n; i += 2) {
        const xi = a + i * h;
        suma += 2 * evaluateFunction(funcStr, xi);
    }
    
    // f(b)
    suma += evaluateFunction(funcStr, b);
    
    return (h / 3) * suma;
}

/**
 * Genera puntos para graficar la función
 */
function generateFunctionPoints(funcStr, a, b, numPoints = 200) {
    const points = [];
    const step = (b - a) / numPoints;
    
    for (let i = 0; i <= numPoints; i++) {
        const x = a + i * step;
        try {
            const y = evaluateFunction(funcStr, x);
            if (isFinite(y) && !isNaN(y)) {
                points.push({ x, y });
            }
        } catch (error) {
            // Ignorar puntos donde la función no está definida
        }
    }
    
    return points;
}

/**
 * Genera puntos para graficar el área aproximada según el método
 */
function generateAreaPoints(funcStr, a, b, n, method) {
    const points = [];
    
    if (method === 'trapecio' || method === 'trapecio-compuesta') {
        // Para trapecio, dibujamos trapecios
        const h = (b - a) / (method === 'trapecio' ? 1 : n);
        const numIntervals = method === 'trapecio' ? 1 : n;
        
        for (let i = 0; i < numIntervals; i++) {
            const x0 = a + i * h;
            const x1 = a + (i + 1) * h;
            const y0 = evaluateFunction(funcStr, x0);
            const y1 = evaluateFunction(funcStr, x1);
            
            // Crear puntos del trapecio
            points.push({ x: x0, y: 0 }); // Punto inferior izquierdo
            points.push({ x: x0, y: y0 }); // Punto superior izquierdo
            points.push({ x: x1, y: y1 }); // Punto superior derecho
            points.push({ x: x1, y: 0 }); // Punto inferior derecho
            points.push({ x: x0, y: 0 }); // Cerrar el trapecio
        }
    } else if (method === 'simpson' || method === 'simpson-compuesta') {
        // Para Simpson, dibujamos parábolas
        const numIntervals = method === 'simpson' ? 1 : n / 2;
        const h = (b - a) / (method === 'simpson' ? 2 : n);
        
        for (let i = 0; i < numIntervals; i++) {
            const x0 = a + (method === 'simpson' ? 0 : 2 * i) * h;
            const x1 = a + (method === 'simpson' ? 1 : 2 * i + 1) * h;
            const x2 = a + (method === 'simpson' ? 2 : 2 * i + 2) * h;
            
            const y0 = evaluateFunction(funcStr, x0);
            const y1 = evaluateFunction(funcStr, x1);
            const y2 = evaluateFunction(funcStr, x2);
            
            // Generar puntos de la parábola interpolante
            const numParabolaPoints = 50;
            for (let j = 0; j <= numParabolaPoints; j++) {
                const t = j / numParabolaPoints;
                const x = x0 + (x2 - x0) * t;
                
                // Interpolación cuadrática de Lagrange
                const L0 = ((x - x1) * (x - x2)) / ((x0 - x1) * (x0 - x2));
                const L1 = ((x - x0) * (x - x2)) / ((x1 - x0) * (x1 - x2));
                const L2 = ((x - x0) * (x - x1)) / ((x2 - x0) * (x2 - x1));
                const y = L0 * y0 + L1 * y1 + L2 * y2;
                
                points.push({ x, y });
            }
            
            // Agregar puntos para cerrar el área
            points.push({ x: x2, y: 0 });
            points.push({ x: x0, y: 0 });
            points.push({ x: x0, y: y0 });
        }
    }
    
    return points;
}

