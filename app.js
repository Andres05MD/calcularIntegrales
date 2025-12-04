// Aplicación principal

let chart = null;

// Inicializar la aplicación
document.addEventListener('DOMContentLoaded', function() {
    const calculateBtn = document.getElementById('calculate');
    calculateBtn.addEventListener('click', calcularIntegral);
    
    // Calcular automáticamente al cargar
    calcularIntegral();
});

function calcularIntegral() {
    try {
        // Obtener valores del formulario
        const method = document.getElementById('method').value;
        const funcStr = document.getElementById('function').value.trim();
        const a = parseFloat(document.getElementById('a').value);
        const b = parseFloat(document.getElementById('b').value);
        const n = parseInt(document.getElementById('n').value);
        
        // Validaciones
        if (!funcStr) {
            throw new Error('Por favor ingresa una función');
        }
        
        if (isNaN(a) || isNaN(b)) {
            throw new Error('Los límites a y b deben ser números válidos');
        }
        
        if (a >= b) {
            throw new Error('El límite inferior (a) debe ser menor que el límite superior (b)');
        }
        
        if (isNaN(n) || n < 1) {
            throw new Error('El número de subintervalos debe ser un entero positivo');
        }
        
        // Validación especial para Simpson compuesta
        if (method === 'simpson-compuesta' && n % 2 !== 0) {
            throw new Error('Para la regla de Simpson compuesta, n debe ser un número par');
        }
        
        // Calcular la integral según el método seleccionado
        let resultado;
        let metodoNombre;
        
        switch(method) {
            case 'trapecio':
                resultado = trapecioSimple(funcStr, a, b);
                metodoNombre = 'Regla del Trapecio';
                break;
            case 'trapecio-compuesta':
                resultado = trapecioCompuesta(funcStr, a, b, n);
                metodoNombre = 'Regla del Trapecio Compuesta';
                break;
            case 'simpson':
                resultado = simpsonSimple(funcStr, a, b);
                metodoNombre = 'Regla de Simpson';
                break;
            case 'simpson-compuesta':
                resultado = simpsonCompuesta(funcStr, a, b, n);
                metodoNombre = 'Regla de Simpson Compuesta';
                break;
            default:
                throw new Error('Método no válido');
        }
        
        // Mostrar resultado
        mostrarResultado(metodoNombre, resultado, funcStr, a, b, n);
        
        // Generar gráfica
        generarGrafica(funcStr, a, b, n, method);
        
    } catch (error) {
        mostrarError(error.message);
    }
}

function mostrarResultado(metodo, resultado, funcStr, a, b, n) {
    const resultBox = document.getElementById('result');
    resultBox.className = 'result-box show';
    
    let contenido = `
        <h3>Resultado</h3>
        <p><strong>Método:</strong> ${metodo}</p>
        <p><strong>Función:</strong> f(x) = ${funcStr}</p>
        <p><strong>Intervalo:</strong> [${a}, ${b}]</p>
    `;
    
    if (metodo.includes('Compuesta')) {
        contenido += `<p><strong>Subintervalos:</strong> ${n}</p>`;
    }
    
    contenido += `
        <div class="result-value">∫[${a}, ${b}] f(x)dx ≈ ${resultado.toFixed(10)}</div>
    `;
    
    resultBox.innerHTML = contenido;
}

function mostrarError(mensaje) {
    const resultBox = document.getElementById('result');
    resultBox.className = 'result-box show error';
    resultBox.innerHTML = `<strong>Error:</strong> ${mensaje}`;
}

function generarGrafica(funcStr, a, b, n, method) {
    const ctx = document.getElementById('integralChart').getContext('2d');
    
    // Generar puntos de la función
    const functionPoints = generateFunctionPoints(funcStr, a, b, 300);
    const functionData = functionPoints.map(p => ({ x: p.x, y: p.y }));
    
    // Generar puntos del área aproximada
    const areaPoints = generateAreaPoints(funcStr, a, b, n, method);
    
    // Configurar datos para Chart.js
    const datasets = [
        {
            label: 'Función f(x)',
            data: functionData,
            borderColor: '#000000',
            backgroundColor: 'rgba(0, 0, 0, 0.05)',
            borderWidth: 2,
            fill: false,
            pointRadius: 0,
            tension: 0.1
        }
    ];
    
    // Agregar área aproximada si hay puntos
    if (areaPoints.length > 0) {
        // Para trapecio, necesitamos crear polígonos
        if (method === 'trapecio' || method === 'trapecio-compuesta') {
            const h = (b - a) / (method === 'trapecio' ? 1 : n);
            const numIntervals = method === 'trapecio' ? 1 : n;
            
            for (let i = 0; i < numIntervals; i++) {
                const x0 = a + i * h;
                const x1 = a + (i + 1) * h;
                const y0 = evaluateFunction(funcStr, x0);
                const y1 = evaluateFunction(funcStr, x1);
                
                // Crear puntos del trapecio para el área (ordenados para formar polígono cerrado)
                const trapezoidPoints = [
                    { x: x0, y: 0 },
                    { x: x0, y: y0 },
                    { x: x1, y: y1 },
                    { x: x1, y: 0 },
                    { x: x0, y: 0 }  // Cerrar el polígono
                ];
                
                datasets.push({
                    label: i === 0 ? 'Área aproximada' : '',
                    data: trapezoidPoints,
                    borderColor: 'rgba(0, 0, 0, 0.6)',
                    backgroundColor: 'rgba(0, 0, 0, 0.2)',
                    borderWidth: 2,
                    fill: true,
                    pointRadius: 0,
                    tension: 0,
                    showLine: true
                });
            }
        } else {
            // Para Simpson, crear áreas bajo las parábolas
            const numIntervals = method === 'simpson' ? 1 : n / 2;
            const h = (b - a) / (method === 'simpson' ? 2 : n);
            
            for (let i = 0; i < numIntervals; i++) {
                const x0 = a + (method === 'simpson' ? 0 : 2 * i) * h;
                const x1 = a + (method === 'simpson' ? 1 : 2 * i + 1) * h;
                const x2 = a + (method === 'simpson' ? 2 : 2 * i + 2) * h;
                
                const y0 = evaluateFunction(funcStr, x0);
                const y1 = evaluateFunction(funcStr, x1);
                const y2 = evaluateFunction(funcStr, x2);
                
                // Generar puntos de la parábola
                const parabolaPoints = [{ x: x0, y: 0 }];
                const numParabolaPoints = 50;
                
                for (let j = 0; j <= numParabolaPoints; j++) {
                    const t = j / numParabolaPoints;
                    const x = x0 + (x2 - x0) * t;
                    
                    // Interpolación cuadrática de Lagrange
                    const L0 = ((x - x1) * (x - x2)) / ((x0 - x1) * (x0 - x2));
                    const L1 = ((x - x0) * (x - x2)) / ((x1 - x0) * (x1 - x2));
                    const L2 = ((x - x0) * (x - x1)) / ((x2 - x0) * (x2 - x1));
                    const y = L0 * y0 + L1 * y1 + L2 * y2;
                    
                    parabolaPoints.push({ x, y });
                }
                
                parabolaPoints.push({ x: x2, y: 0 });
                parabolaPoints.push({ x: x0, y: 0 });  // Cerrar el polígono
                
                datasets.push({
                    label: i === 0 ? 'Área aproximada' : '',
                    data: parabolaPoints,
                    borderColor: 'rgba(0, 0, 0, 0.6)',
                    backgroundColor: 'rgba(0, 0, 0, 0.2)',
                    borderWidth: 2,
                    fill: true,
                    pointRadius: 0,
                    tension: 0.3,
                    showLine: true
                });
            }
        }
    }
    
    // Destruir gráfica anterior si existe
    if (chart) {
        chart.destroy();
    }
    
    // Crear nueva gráfica
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: `Aproximación de ∫[${a}, ${b}] f(x)dx`,
                    font: {
                        size: 18,
                        weight: 'bold'
                    }
                },
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    mode: 'index',
                    intersect: false
                }
            },
            scales: {
                x: {
                    type: 'linear',
                    position: 'bottom',
                    title: {
                        display: true,
                        text: 'x',
                        font: {
                            size: 14,
                            weight: 'bold'
                        }
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'f(x)',
                        font: {
                            size: 14,
                            weight: 'bold'
                        }
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    }
                }
            },
            interaction: {
                mode: 'nearest',
                axis: 'x',
                intersect: false
            }
        }
    });
}

