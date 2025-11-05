let trees = [];
let treesByDiameter = {};
const TREES_PER_ROW = 5;
const TOTAL_TREES = 35;
const MIN_SIZE = 80; // 恢复基础大小
const SIZE_INCREMENT = 5; // 恢复增量
const SPACING = 200; // 进一步增加间距
let dataLoaded = false;
let speciesByDiameter = {};
let treeImages = {};
let imagesLoaded = false;

// 树种与图片的映射
const speciesImageMap = {
  'London planetree': 'londonPlanetree',
  'American elm': 'elmAmerican',
  'Callery pear': 'pearCallery',
  'honeylocust': 'honeylocust',
  'Unknown live tree': 'littleTree'
};

function preload() {
  // 加载树的图片 - 使用实际文件名（带空格）
  treeImages.londonPlanetree = loadImage('LONDON PLANETREE.png', 
    () => console.log('London Planetree loaded'), 
    () => console.log('London Planetree failed'));
  treeImages.elmAmerican = loadImage('ELM AMERICAN.png',
    () => console.log('Elm American loaded'),
    () => console.log('Elm American failed'));
  treeImages.pearCallery = loadImage('PEAR CALLERY.png',
    () => console.log('Pear Callery loaded'),
    () => console.log('Pear Callery failed'));
  treeImages.honeylocust = loadImage('HONEYLOCUST.png',
    () => console.log('Honeylocust loaded'),
    () => console.log('Honeylocust failed'));
  treeImages.littleTree = loadImage('little tree.png',
    () => console.log('Little tree loaded'),
    () => console.log('Little tree failed'));
  
  // 加载数据
  loadJSON('https://data.cityofnewyork.us/resource/kyad-zm4j.json?$limit=10000', 
    processData, 
    loadError
  );
}

function setup() {
  createCanvas(800, 400);
  background(255);
  imagesLoaded = true;
}

function draw() {
  background(255);
  
  if (!dataLoaded || trees.length === 0 || !imagesLoaded) {
    fill(0);
    textAlign(CENTER, CENTER);
    text('Loading...', width/2, height/2);
    return;
  }

  const treesToDraw = trees.slice(0, TOTAL_TREES);
  const treeSizes = treesToDraw.map((tree, index) => MIN_SIZE + index * SIZE_INCREMENT);
  const maxSize = Math.max(...treeSizes);
  
  const canvasWidth = TREES_PER_ROW * (maxSize + SPACING) + SPACING * 2;
  const rows = Math.ceil(TOTAL_TREES / TREES_PER_ROW);
  const canvasHeight = rows * (maxSize + SPACING + 80) + SPACING + 150; // 进一步增加底部空间
  
  resizeCanvas(canvasWidth, canvasHeight);
  
  treesToDraw.forEach((tree, index) => {
    const rowNum = Math.floor(index / TREES_PER_ROW);
    const colNum = index % TREES_PER_ROW;
    
    // 树的大小根据直径决定 - 完全按照直径比例变化
    const diameterRatio = tree.diameter / trees[0].diameter;
    const treeSize = MIN_SIZE * Math.sqrt(diameterRatio);
    
    // 计算位置 - 每棵树在自己的格子里
    const cellX = colNum * (maxSize + SPACING) + SPACING * 1.5;
    const cellY = rowNum * (maxSize + SPACING + 80) + SPACING;
    
    // 树的中心 x 坐标
    const treeCenterX = cellX + maxSize / 2;
    
    // 所有树的底部对齐在同一高度
    const treeBottomY = cellY + maxSize - 10; // 统一的底部位置
    const treeCenterY = treeBottomY - treeSize / 2; // 根据树的大小计算中心点
    
    // 绘制树
    drawTree(treeCenterX, treeCenterY, treeSize, tree.topSpecies);
    
    // 文字显示在统一的位置（树底部下方）
    const textStartY = cellY + maxSize + 5;
    
    // 显示直径
    fill(0);
    noStroke();
    textAlign(CENTER, TOP);
    textSize(10);
    text(tree.diameter.toFixed(1) + '"', treeCenterX, textStartY);
    
    // 显示品种名称和数量
    if (tree.topSpecies && tree.speciesCount) {
      textSize(8);
      const speciesText = `${tree.topSpecies} (${tree.speciesCount})`;
      text(speciesText, treeCenterX, textStartY + 15);
    }
  });
}

function processData(data) {
  data.forEach(tree => {
    const diameter = parseFloat(tree.tree_dbh || tree.dbh || tree.diameter || 0);
    const species = tree.spc_common || tree.species || 'Unknown';
    
    if (!isNaN(diameter) && diameter > 0) {
      if (!treesByDiameter[diameter]) {
        treesByDiameter[diameter] = {
          diameter: diameter,
          count: 0
        };
      }
      
      treesByDiameter[diameter].count++;
      
      // 追踪品种
      if (!speciesByDiameter[diameter]) {
        speciesByDiameter[diameter] = {};
      }
      if (!speciesByDiameter[diameter][species]) {
        speciesByDiameter[diameter][species] = 0;
      }
      speciesByDiameter[diameter][species]++;
    }
  });
  
  const sortedDiameters = Object.keys(treesByDiameter)
    .map(d => parseFloat(d))
    .sort((a, b) => a - b);
  
  trees = sortedDiameters.map(d => {
    const treeData = treesByDiameter[d];
    const species = speciesByDiameter[d];
    
    // 找出该直径中数量最多的品种
    let maxSpecies = 'Unknown';
    let maxCount = 0;
    
    if (species) {
      for (let sp in species) {
        if (species[sp] > maxCount) {
          maxCount = species[sp];
          maxSpecies = sp;
        }
      }
    }
    
    return {
      ...treeData,
      topSpecies: maxSpecies,
      speciesCount: maxCount
    };
  });
  
  if (trees.length < TOTAL_TREES && trees.length > 0) {
    const lastTree = trees[trees.length - 1];
    const increment = 0.5;
    while (trees.length < TOTAL_TREES) {
      trees.push({
        diameter: lastTree.diameter + increment * (trees.length - sortedDiameters.length + 1),
        topSpecies: lastTree.topSpecies,
        speciesCount: lastTree.speciesCount
      });
    }
  }
  
  trees = trees.slice(0, TOTAL_TREES);
  dataLoaded = true;
  
  // Output the most common species for each diameter
  console.log('=== Most Common Tree Species by Diameter ===');
  trees.forEach(tree => {
    console.log(`Diameter ${tree.diameter.toFixed(1)}" - Most Common: ${tree.topSpecies} (${tree.speciesCount} trees)`);
  });
  console.log('============================================');
  
  redraw();
}

function loadError(error) {
  console.log('Data load error:', error);
  dataLoaded = true;
}

function drawTree(x, y, size, species) {
  push();
  imageMode(CENTER);
  
  // 根据品种精确匹配对应的图片
  let imgKey = 'littleTree'; // 默认使用 little tree
  
  // 打印品种名称用于调试
  if (frameCount === 1) {
    console.log('Species:', species);
  }
  
  // 精确匹配品种名称
  const upperSpecies = species.toUpperCase();
  
  if (upperSpecies === 'LONDON PLANETREE' || species === 'London planetree') {
    imgKey = 'londonPlanetree';
  } else if (upperSpecies === 'PEAR, CALLERY' || species === 'Callery pear' || upperSpecies.includes('CALLERY')) {
    imgKey = 'pearCallery';
  } else if (upperSpecies === 'HONEYLOCUST' || species === 'honeylocust' || upperSpecies.includes('HONEYLOCUST')) {
    imgKey = 'honeylocust';
  } else if (upperSpecies === 'ELM, AMERICAN' || species === 'American elm' || upperSpecies.includes('AMERICAN ELM')) {
    imgKey = 'elmAmerican';
  } else if (upperSpecies === 'UNKNOWN LIVE TREES' || upperSpecies.includes('UNKNOWN')) {
    imgKey = 'littleTree';
  }
  
  // 绘制树的图片
  const img = treeImages[imgKey];
  if (img && img.width > 0) {
    image(img, x, y, size, size);
  } else {
    // 如果图片未加载，绘制一个简单的占位符
    fill(100, 100, 100);
    noStroke();
    ellipse(x, y - size/4, size * 0.6, size * 0.6);
    fill(101, 67, 33);
    rect(x - size/20, y, size/10, size/3);
  }
  
  pop();
}

function isPointInTriangle(px, py, x1, y1, x2, y2, x3, y3) {
  const areaOrig = Math.abs((x2-x1)*(y3-y1) - (x3-x1)*(y2-y1));
  const area1 = Math.abs((x1-px)*(y2-py) - (x2-px)*(y1-py));
  const area2 = Math.abs((x2-px)*(y3-py) - (x3-px)*(y2-py));
  const area3 = Math.abs((x3-px)*(y1-py) - (x1-px)*(y3-py));
  return Math.abs(areaOrig - (area1 + area2 + area3)) < 1;
}