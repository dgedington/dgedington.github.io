/**
 * Global JavaScript functions for the Collatz Explorer website.
 * Includes menu toggling, sequence calculation, and tree visualization logic.
 * * NOTE: All core Collatz calculations now use BigInt for large number safety.
 */

// Global array to store node bounds and state for click detection
let treeNodes = []; 

// --- 1. Navigation Menu Toggle (Used on all pages) ---

function toggleMenu() {
    var x = document.getElementById("myLinks");
    if (x.className === "nav-links") {
        x.className += " responsive";
    } else {
        x.className = "nav-links";
    }
    // Set canvas dimensions on toggle for responsive design
    const canvas = document.getElementById('treeCanvas');
    if (canvas) {
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
    }
}

// --- 2. Sequence Calculator Logic (Used on calculator.html) ---

/**
 * Calculates and displays the standard Collatz sequence for a given number (n), 
 * and draws a line graph of the resulting sequence.
 */
function calculateAndDisplaySequence() {
    const input = document.getElementById('startNumber');
    const resultsDiv = document.getElementById('results');
    const canvas = document.getElementById('sequenceGraph');
    let n_start = BigInt(input.value.trim());

    if (n_start <= 0n) {
        resultsDiv.innerHTML = '<p class="text-red-500">Please enter a positive integer.</p>';
        return;
    }
    
    let n = n_start;
    const sequence = [n.toString()];
    let maxVal = n;
    let steps = 0;

    // Collatz Calculation Loop using BigInt
    while (n !== 1n) {
        if (n % 2n === 0n) {
            n = n / 2n;
        } else {
            // Check for potential overflow for extremely large numbers
            // We check against a high BigInt value, although BigInt itself prevents standard JS overflow
            if (n > 10n**1000n) { 
                 resultsDiv.innerHTML = '<p class="text-red-500">Number is too large for comfortable display/calculation.</p>';
                 return;
            }
            n = (3n * n) + 1n;
        }
        sequence.push(n.toString());
        if (n > maxVal) maxVal = n;
        steps++;
        
        // Safety break for extremely long sequences
        if (steps > 1500) {
            resultsDiv.innerHTML = '<p class="text-yellow-600">Calculation stopped after 1500 steps to prevent freezing.</p>';
            break;
        }
    }
    
    // Convert BigInt maxVal to Number for display/plotting if possible, or string
    const maxValDisplay = maxVal > BigInt(Number.MAX_SAFE_INTEGER) ? maxVal.toString() : Number(maxVal).toFixed(0);

    // Display Results Summary
    resultsDiv.innerHTML = `
        <h2 class="text-xl font-bold mt-4 mb-2">Sequence Analysis for N=${sequence[0]}</h2>
        <p><strong>Total Length:</strong> ${sequence.length - 1} steps</p>
        <p><strong>Maximum Value Reached:</strong> ${maxValDisplay}</p>
        <p class="sequence-text mt-4"><strong>Sequence:</strong> ${sequence.join(' &rarr; ')}</p>
    `;
    
    // Draw the graph (must use Number for the sequence values)
    const seqForPlot = sequence.map(s => {
        try {
            return Number(s);
        } catch (e) {
            // Use 0 if the number is too large to fit in a standard Number
            return 0; 
        }
    });
    drawSequenceGraph(seqForPlot, canvas, Number(maxVal));
}


/**
 * Draws the line graph for the calculated sequence. (Uses Number inputs)
 */
function drawSequenceGraph(sequence, canvas, maxVal) {
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = canvas.offsetHeight;
    
    ctx.clearRect(0, 0, width, height);

    if (sequence.length <= 1) return;

    // Define margins and scaling
    const margin = 40;
    const graphWidth = width - 2 * margin;
    const graphHeight = height - 2 * margin;
    const xUnit = graphWidth / (sequence.length - 1);
    const yUnit = graphHeight / (maxVal > 1 ? maxVal : 1);

    // Draw Axes (Simplified)
    ctx.strokeStyle = '#95a5a6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    // X-axis (bottom)
    ctx.moveTo(margin, height - margin);
    ctx.lineTo(width - margin, height - margin);
    // Y-axis (left)
    ctx.moveTo(margin, height - margin);
    ctx.lineTo(margin, margin);
    ctx.stroke();

    // Draw the line graph
    ctx.beginPath();
    ctx.strokeStyle = '#2c3e50';
    ctx.lineWidth = 2;
    
    sequence.forEach((value, index) => {
        const x = margin + index * xUnit;
        const y = height - margin - value * yUnit;
        
        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }

        // Draw circles for data points
        ctx.fillStyle = '#1abc9c';
        ctx.fillRect(x - 2, y - 2, 4, 4);
    });
    
    ctx.stroke();

    // Label the starting number and max value
    ctx.fillStyle = '#34495e';
    ctx.font = '10px Arial';
    ctx.fillText('1', margin + 5, height - margin - 5);
    ctx.fillText(maxVal.toString(), margin + 5, margin + 10);
}


// --- 3. Path Analyzer Logic (Used on path_analyzer.html) ---

/**
 * Calculates the final algebraic path variables (n, m, f) for a starting number N.
 * @param {string} startN The starting number as a string.
 * @returns {object} {n: Number, m: Number, f: string, sequence: string[]}
 */
function calculatePathVariables(startN) {
    try {
        let currentN = BigInt(startN.trim());
        let n = 0n; // Odd steps exponent (3^n)
        let m = 0n; // Total steps exponent (2^m)
        let f = 0n; // Path constant
        
        // Use BigInt suffix 'n' for all constants
        const THREE = 3n;
        const ONE = 1n;
        const TWO = 2n;

        const sequence = [currentN.toString()];
        let maxVal = currentN;

        if (currentN <= 0n) return { error: "Please enter a positive integer." };
        if (currentN === 1n) return { n: 0, m: 0, f: "0", sequence: ["1"] };

        while (currentN !== 1n) {
            
            if (currentN % TWO === 1n) {
                // ODD Step (3x+1)
                
                // 1. Calculate 2^m. Use bit shift for efficiency: 1n << m
                const two_pow_m = ONE << Number(m); 
                
                // 2. Update f: f_new = 3 * f_old + 2^m (Crucial recurrence)
                f = THREE * f + two_pow_m;
                
                // 3. Update n: The exponent of 3 increases
                n++;
                
                // 4. Apply the 3x+1 rule to the number
                currentN = THREE * currentN + ONE;

            } else {
                // EVEN Step (x/2)
                currentN = currentN / TWO;
                // n and f remain unchanged for x/2 steps
            }
            
            // 5. Update m: The exponent of 2 increases for EVERY step
            m++;
            
            sequence.push(currentN.toString());
            if (currentN > maxVal) maxVal = currentN;

            // Safety break
            if (m > 2000n) {
                return { error: "Sequence exceeded safety limit of 2000 steps. Results may be truncated.", n: Number(n), m: Number(m), f: f.toString(), sequence: sequence };
            }
        }
        
        // Return results, converting BigInts for n and m back to standard numbers
        return { 
            n: Number(n), 
            m: Number(m), 
            f: f.toString(), 
            sequence: sequence 
        };

    } catch (e) {
        return { error: "An unexpected error occurred or input is invalid. Check input size." };
    }
}


function displayPathAnalysis() {
    const input = document.getElementById('startNumber');
    const resultsDiv = document.getElementById('results');
    
    // Clear previous results
    resultsDiv.innerHTML = ''; 

    const startN = input.value.trim();

    if (!startN || !/^\d+$/.test(startN) || BigInt(startN) <= 0n) {
        resultsDiv.innerHTML = '<p class="text-red-500">Please enter a positive integer (N).</p>';
        return;
    }

    const analysis = calculatePathVariables(startN);

    if (analysis.error) {
        resultsDiv.innerHTML = `<div class="error-box"><p>${analysis.error}</p></div>`;
        return;
    }
    
    // The core algebraic formula
    const formulaOutput = `
        <div class="formula-result">
            $$ 1 = \\frac{3^{${analysis.n}} \\cdot ${startN} + ${analysis.f}}{2^{${analysis.m}}} $$
        </div>
    `;

    // Calculate efficiency for display
    const efficiency = analysis.n > 0 ? (analysis.m / analysis.n).toFixed(3) : "N/A";

    // Display summary data
    const summaryOutput = `
        <div class="summary-grid">
            <div class="summary-item">n (Odd Steps, $3^n$)<span>${analysis.n}</span></div>
            <div class="summary-item">m (Total Steps, $2^m$)<span>${analysis.m}</span></div>
            <div class="summary-item">f (Path Constant)<span>${analysis.f}</span></div>
            <div class="summary-item">Path Efficiency (m/n)<span>${efficiency}</span></div>
        </div>
    `;

    // Display the sequence path
    const sequenceOutput = `
        <h3 class="text-xl font-bold mt-8 mb-4 border-b pb-2 text-gray-700">Sequence Trace</h3>
        <p class="sequence-text">${analysis.sequence.join(' &rarr; ')}</p>
    `;

    resultsDiv.innerHTML = `
        <h2 class="text-2xl font-bold mt-4 mb-4 text-center text-blue-800">Final Algebraic Path for N=${startN}</h2>
        ${formulaOutput}
        ${summaryOutput}
        ${sequenceOutput}
    `;
    
    // Re-render KaTeX after injecting new content
    if (typeof renderMathInElement === 'function') {
        renderMathInElement(resultsDiv, {
            delimiters: [
                {left: '$$', right: '$$', display: true}, 
                {left: '$', right: '$', display: false}
            ]
        });
    }
}


// --- 4. Tree Visualization Logic (Used on visualizations.html) ---

/**
 * Initializes the drawing of the compressed Collatz Binary Tree (Algebraic).
 * @param {Object} [highlightNode] - Optional object containing the node to highlight.
 */
function drawCompressedTree(highlightNode = null) {
    const startSymbol = document.getElementById('startN').value.toUpperCase(); // Should be 'N'
    const depth = parseInt(document.getElementById('depth').value);
    const canvas = document.getElementById('treeCanvas');

    if (!canvas) return;

    if (!startSymbol || isNaN(depth) || depth < 1 || depth > 8) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#e74c3c';
        ctx.font = 'bold 16px Inter';
        ctx.textAlign = 'center';
        ctx.fillText('Please ensure N is set and Depth is between 1 and 8.', canvas.width / 2, canvas.height / 2);
        return;
    }
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = canvas.offsetHeight;
    
    ctx.clearRect(0, 0, width, height);

    // Clear nodes only if drawing a fresh tree (not just highlighting)
    if (!highlightNode) {
        treeNodes = []; 
    }

    // Add click listener only once
    if (!canvas.initialized) {
        canvas.addEventListener('click', handleCanvasClick);
        canvas.initialized = true;
    }

    // Initial branch length calculation ensures the widest level (at maxDepth) fits
    const maxNodesAtBase = Math.pow(2, depth - 1);
    const minBranchLength = 15; // Minimum horizontal space per node
    const initialBranchLength = Math.max(width / maxNodesAtBase / 2, minBranchLength * Math.pow(2, depth - 2));

    // The root node (N) has n=0, m=0, f=0
    const rootState = { n: 0, m: 0, f: 0 }; 

    // Start drawing the tree from the root
    drawNode(ctx, startSymbol, width / 2, 40, initialBranchLength, 1, depth, true, rootState, highlightNode);
}


/**
 * Recursively draws a node and its children in the compressed Collatz tree.
 * The node now displays only the minimal state {n, m, f}.
 */
function drawNode(ctx, expression, x, y, branchLength, currentDepth, maxDepth, isLeftmostPath, pathState, highlightNode) {
    if (currentDepth > maxDepth) return;

    // --- 1. Format the display expression (MINIMAL Notation) ---
    const displayN = `n: ${pathState.n}`;
    const displayM = `m: ${pathState.m}`;
    const displayF = `f: ${pathState.f}`;

    // --- 2. Node Styling and Dimension Calculation (MUCH SMALLER) ---
    const nodeFontSize = '8px'; 
    const textLineHeight = 10;
    const paddingX = 4; // Minimal padding
    const paddingY = 3;
    
    // Node will show 3 lines (n, m, f)
    const numLines = 3; 
    const nodeHeight = (numLines * textLineHeight) + (2 * paddingY); 

    // Calculate Node Width based on the widest text
    ctx.font = `bold ${nodeFontSize} Inter`; 
    const nWidth = ctx.measureText(displayN).width;
    const mWidth = ctx.measureText(displayM).width;
    const fWidth = ctx.measureText(displayF).width;
    const textWidth = Math.max(nWidth, mWidth, fWidth);
    const nodeWidth = textWidth + 2 * paddingX;
    
    // Position Calculations
    const radius = 3; // Smaller radius
    const rectX = x - nodeWidth / 2;
    const rectY = y - nodeHeight / 2;

    // --- Node Styling based on 'Path to 1' potential ---
    let nodeFillColor = '#3498db'; // Blue for general paths
    let nodeStrokeColor = '#2980b9';
    
    if (isLeftmostPath) {
        nodeFillColor = '#f39c12'; // Gold/Yellow
        nodeStrokeColor = '#e67e22';
    }
    
    // --- 3. Drawing the Node (Rounded Box) ---
    
    ctx.fillStyle = nodeFillColor;
    ctx.strokeStyle = nodeStrokeColor;
    ctx.lineWidth = 2;
    
    // Draw Rounded Rectangle
    ctx.beginPath();
    ctx.moveTo(rectX + radius, rectY);
    ctx.lineTo(rectX + nodeWidth - radius, rectY);
    ctx.arcTo(rectX + nodeWidth, rectY, rectX + nodeWidth, rectY + radius, radius);
    ctx.lineTo(rectX + nodeWidth, rectY + nodeHeight - radius);
    ctx.arcTo(rectX + nodeWidth, rectY + nodeHeight, rectX + nodeWidth - radius, rectY + nodeHeight, radius);
    ctx.lineTo(rectX + radius, rectY + nodeHeight);
    ctx.arcTo(rectX, rectY + nodeHeight, rectX, rectY + nodeHeight - radius, radius);
    ctx.lineTo(rectX, rectY + radius);
    ctx.arcTo(rectX, rectY, rectX + radius, rectY, radius);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // --- 4. Drawing the Text (MINIMAL) ---
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${nodeFontSize} Inter`; 

    // Draw the three state values: n, m, f
    ctx.fillText(displayN, x, rectY + paddingY + textLineHeight / 2);
    ctx.fillText(displayM, x, rectY + paddingY + textLineHeight * 1.5);
    ctx.fillText(displayF, x, rectY + paddingY + textLineHeight * 2.5);

    // --- 5. Store Node Data for Clicks (Only on first draw, not highlight redraw) ---
    if (!highlightNode) {
        const nPower = pathState.n > 1 ? `^${pathState.n}` : (pathState.n === 1 ? '' : '');
        const mPower = pathState.m > 1 ? `^${pathState.m}` : (pathState.m === 1 ? '' : '');
        const fPart = pathState.f !== 0 ? ` + ${pathState.f}` : '';

        // Store the information needed for the details panel
        treeNodes.push({
            x: rectX, 
            y: rectY, 
            width: nodeWidth, 
            height: nodeHeight, 
            state: { ...pathState },
            fullFormula: {
                 numerator: `${pathState.n > 0 ? `3${nPower}N` : 'N'}${fPart}`,
                 denominator: `2${mPower}`
            },
            isLeftmost: isLeftmostPath
        });
    }

    // --- 6. Draw Highlight (if requested) ---
    if (highlightNode && 
        highlightNode.state.n === pathState.n && 
        highlightNode.state.m === pathState.m && 
        highlightNode.state.f === pathState.f) {
        
        // Draw a thick, red border around the node
        ctx.strokeStyle = 'rgba(231, 76, 60, 0.8)'; // Red
        ctx.lineWidth = 4;
        
        ctx.beginPath();
        ctx.moveTo(rectX + radius, rectY);
        ctx.lineTo(rectX + nodeWidth - radius, rectY);
        ctx.arcTo(rectX + nodeWidth, rectY, rectX + nodeWidth, rectY + radius, radius);
        ctx.lineTo(rectX + nodeWidth, rectY + nodeHeight - radius);
        ctx.arcTo(rectX + nodeWidth, rectY + nodeHeight, rectX + nodeWidth - radius, rectY + nodeHeight, radius);
        ctx.lineTo(rectX + radius, rectY + nodeHeight);
        ctx.arcTo(rectX, rectY + nodeHeight, rectX, rectY + nodeHeight - radius, radius);
        ctx.lineTo(rectX, rectY + radius);
        ctx.arcTo(rectX, rectY, rectX + radius, rectY, radius);
        ctx.closePath();
        ctx.stroke();
    }


    // Stop recursion if max depth is reached
    if (currentDepth === maxDepth) return;

    // Vertical spacing between levels (Remains 110 for better separation)
    const ySpacing = 110; 
    
    // Calculate new branch length for children (halved for tighter packing)
    const nextBranchLength = branchLength / 2;
    
    // Function to draw the line segment and label
    const drawBranch = (childX, childY, color, label) => {
        ctx.beginPath();
        // Start from the bottom middle of the current node
        ctx.moveTo(x, rectY + nodeHeight);
        // End at the top middle of the child node
        ctx.lineTo(childX, childY - nodeHeight / 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Add a small label above the line to indicate the operation
        const midX = (x + childX) / 2;
        const midY = (y + childY) / 2 - 10;
        ctx.fillStyle = '#34495e';
        ctx.font = '10px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(label, midX, midY);
    };

    // --- 1. Left Child (Assumed Even Path: N/2) ---
    // N/2 operation: Denominator power (m) increases by 1. n and f are unchanged.
    const leftX = x - branchLength;
    const leftY = y + ySpacing;
    const nextLeftState = { 
        n: pathState.n, 
        m: pathState.m + 1, 
        f: pathState.f 
    };
    
    drawBranch(leftX, leftY, '#27ae60', 'N is Even (N/2)'); // Green for Division
    drawNode(ctx, expression, leftX, leftY, nextBranchLength, currentDepth + 1, maxDepth, isLeftmostPath, nextLeftState, highlightNode);
    
    // --- 2. Right Child (Assumed Odd Path: (3N+1)/2) ---
    // (3N+1)/2 operation: n increases by 1, m increases by 1.
    const rightX = x + branchLength;
    const rightY = y + ySpacing;
    const nextRightState = { 
        n: pathState.n + 1, 
        m: pathState.m + 1, 
        // CORRECTED f recurrence: f_next = 3 * f_current + 2^m
        f: 3 * pathState.f + Math.pow(2, pathState.m) 
    };

    drawBranch(rightX, rightY, '#8e44ad', 'N is Odd ((3N+1)/2)'); // Purple for Multiplication
    drawNode(ctx, expression, rightX, rightY, nextBranchLength, currentDepth + 1, maxDepth, false, nextRightState, highlightNode);
}


/**
 * Handles canvas clicks to detect which node was selected and display its details.
 */
function handleCanvasClick(event) {
    const canvas = document.getElementById('treeCanvas');
    const rect = canvas.getBoundingClientRect();
    
    // Adjust mouse coordinates to canvas coordinates
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    let clickedNode = null;

    // Iterate through stored nodes to find the hit
    for (const node of treeNodes) {
        if (x >= node.x && x <= node.x + node.width &&
            y >= node.y && y <= node.y + node.height) {
            clickedNode = node;
            break;
        }
    }

    const detailsDiv = document.getElementById('nodeDetails');

    if (clickedNode) {
        const formula = clickedNode.fullFormula;

        detailsDiv.innerHTML = `
            <h3 class="text-xl font-bold text-gray-800 mb-4 border-b pb-2">Selected Node Details</h3>
            <div class="grid grid-cols-3 gap-4 text-center">
                <div class="p-2 bg-blue-100 rounded"><strong>n (Odd Steps)</strong><span class="block text-2xl font-mono text-blue-700">${clickedNode.state.n}</span></div>
                <div class="p-2 bg-green-100 rounded"><strong>m (Total Steps)</strong><span class="block text-2xl font-mono text-green-700">${clickedNode.state.m}</span></div>
                <div class="p-2 bg-purple-100 rounded"><strong>f (Constant Term)</strong><span class="block text-2xl font-mono text-purple-700">${clickedNode.state.f}</span></div>
            </div>
            <div class="mt-6 p-4 bg-white border border-gray-200 rounded-lg shadow-inner">
                <p class="font-bold mb-2 text-lg text-center text-gray-700">Full Algebraic Expression:</p>
                <!-- Display the formula clearly using stacked text -->
                <div class="flex flex-col items-center">
                    <span class="text-2xl font-bold text-gray-900">${formula.numerator}</span>
                    <hr class="w-1/2 border-t-2 border-gray-400 my-1">
                    <span class="text-2xl font-bold text-gray-900">${formula.denominator}</span>
                </div>
                <p class="mt-4 text-sm text-center text-gray-600">
                    This represents the sequence value after ${clickedNode.state.n} Odd steps and ${clickedNode.state.m - clickedNode.state.n} Even steps.
                </p>
            </div>
        `;

        // Redraw the tree with the selected node highlighted
        drawCompressedTree(clickedNode);

    } else {
        detailsDiv.innerHTML = '<p class="text-gray-500 text-center">Click on a node in the tree to view its full algebraic expression.</p>';
        // Redraw the tree without a highlight to clear any previous selection
        drawCompressedTree(null); 
    }
}