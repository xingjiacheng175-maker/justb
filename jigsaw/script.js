// 获取画布和上下文
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const messageElement = document.getElementById('message');

// 配置面板元素
const configPanel = document.getElementById('configPanel');
const overlay = document.getElementById('overlay');
const gridRowsInput = document.getElementById('gridRows');
const gridColsInput = document.getElementById('gridCols');
const imageUpload = document.getElementById('imageUpload');
const applyConfigBtn = document.getElementById('applyConfig');
const closeConfigBtn = document.getElementById('closeConfig');

// 游戏配置
let gameConfig = {
  rows: 3,
  cols: 4,
  puzzleImage: null,
  borderImageData: null // 存储边框区域的图片数据
};

// 游戏区域设置
const borderArea = {
  x: 100,
  y: 100,
  width: 600,
  height: 400,
  color: '#ffd9d9' // 边框颜色（粉色）
};

// 拼图区域（边框内部）
const puzzleArea = {
  x: borderArea.x + 20,
  y: borderArea.y + 20,
  width: borderArea.width - 40,
  height: borderArea.height - 40,
  color: '#e0e0e0' // 拼图区域颜色（灰色）
};

// 拼图块存放区域
const piecesArea = {
  x: 100,
  y: 520,
  width: 600,
  height: 60,
  color: '#f5f5f5' // 浅灰色背景
};

// 拼图块数据
let puzzlePieces = [];
// 未放置的拼图块
let remainingPieces = [];
// 当前批次的拼图块
let currentBatchPieces = [];
// 已正确放置的拼图块
let placedPieces = [];
// 当前拖动的拼图块索引
let draggedPiece = null;
// 拖动偏移量
let offsetX = 0;
let offsetY = 0;
// 拼图块大小
let pieceWidth = 0;
let pieceHeight = 0;
// 缩放比例
const scaleFactor = 0.6;
// 保存拼图块在选择区域的原始位置
let originalPiecePositions = {};

// 初始化游戏
function initGame() {
  // 计算拼图块大小
  pieceWidth = puzzleArea.width / gameConfig.cols;
  pieceHeight = puzzleArea.height / gameConfig.rows;
  
  // 生成所有拼图块
  generateAllPuzzlePieces();
  
  // 生成第一批3个拼图块
  generateNextBatch();
  
  // 绘制游戏
  drawGame();
}

// 生成所有拼图块
function generateAllPuzzlePieces() {
  puzzlePieces = [];
  placedPieces = [];
  remainingPieces = [];
  
  for (let row = 0; row < gameConfig.rows; row++) {
    for (let col = 0; col < gameConfig.cols; col++) {
      const pieceId = row * gameConfig.cols + col + 1;
      const piece = {
        id: pieceId,
        row: row,
        col: col,
        x: 0, // 将在生成批次时设置
        y: 0, // 将在生成批次时设置
        width: pieceWidth,
        height: pieceHeight,
        correctX: puzzleArea.x + col * pieceWidth,
        correctY: puzzleArea.y + row * pieceHeight,
        isCorrect: false,
        imageData: null // 将在上传图片后设置
      };
      
      puzzlePieces.push(piece);
      remainingPieces.push(piece);
    }
  }
}

// 生成下一批3个拼图块
function generateNextBatch() {
  // 清空当前批次
  currentBatchPieces = [];
  originalPiecePositions = {};
  
  // 随机选择最多3个剩余的拼图块
  const piecesToGenerate = Math.min(3, remainingPieces.length);
  
  for (let i = 0; i < piecesToGenerate; i++) {
    if (remainingPieces.length === 0) break;
    
    // 随机选择一个拼图块
    const randomIndex = Math.floor(Math.random() * remainingPieces.length);
    const piece = remainingPieces.splice(randomIndex, 1)[0];
    
    // 计算缩放后的拼图块尺寸（缩小为适合下方区域的大小）
    const scaledWidth = pieceWidth * scaleFactor;
    const scaledHeight = pieceHeight * scaleFactor;
    
    // 设置拼图块在下方区域的位置，确保居中且有足够间距
    const spacing = 20;
    const totalWidth = scaledWidth * piecesToGenerate + spacing * (piecesToGenerate - 1);
    const startX = piecesArea.x + (piecesArea.width - totalWidth) / 2;
    piece.x = startX + i * (scaledWidth + spacing);
    piece.y = piecesArea.y + (piecesArea.height - scaledHeight) / 2;
    piece.scale = scaleFactor; // 初始为缩小状态
    
    // 保存原始位置和缩放信息
    originalPiecePositions[piece.id] = { 
      x: piece.x, 
      y: piece.y,
      scale: scaleFactor
    };
    
    currentBatchPieces.push(piece);
  }
  
  // 更新消息
  if (remainingPieces.length === 0 && currentBatchPieces.length === 0) {
    messageElement.textContent = '恭喜你完成了所有拼图！';
    
    // 延迟显示视频，让用户先看到完成消息
    setTimeout(() => {
      // 获取视频元素和容器
      const videoContainer = document.getElementById('videoContainer');
      const video = document.getElementById('completionVideo');
      
      // 显示视频容器并播放视频
      videoContainer.style.display = 'flex';
      video.play();
      
      // 监听视频结束事件
      video.onended = function() {
        // 隐藏视频容器
        videoContainer.style.display = 'none';
        
        // 重置游戏
        initGame();
        messageElement.textContent = '';
      };
    }, 2000);
  } else {
    messageElement.textContent = '';
  }
}

// 绘制游戏
function drawGame() {
  // 清空画布
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // 绘制边框区域
  if (gameConfig.borderImageData) {
    // 使用图片作为边框区域背景
    ctx.putImageData(gameConfig.borderImageData, borderArea.x, borderArea.y);
  } else {
    // 没有图片时使用纯色背景
    ctx.fillStyle = borderArea.color;
    ctx.fillRect(borderArea.x, borderArea.y, borderArea.width, borderArea.height);
  }
  ctx.strokeStyle = '#999';
  ctx.strokeRect(borderArea.x, borderArea.y, borderArea.width, borderArea.height);
  
  // 绘制拼图区域（边框内的空白部分）
  ctx.fillStyle = puzzleArea.color;
  ctx.fillRect(puzzleArea.x, puzzleArea.y, puzzleArea.width, puzzleArea.height);
  
  // 绘制网格线
  ctx.strokeStyle = '#ccc';
  ctx.lineWidth = 1;
  
  // 绘制垂直线
  for (let i = 1; i < gameConfig.cols; i++) {
    const x = puzzleArea.x + i * pieceWidth;
    ctx.beginPath();
    ctx.moveTo(x, puzzleArea.y);
    ctx.lineTo(x, puzzleArea.y + puzzleArea.height);
    ctx.stroke();
  }
  
  // 绘制水平线
  for (let i = 1; i < gameConfig.rows; i++) {
    const y = puzzleArea.y + i * pieceHeight;
    ctx.beginPath();
    ctx.moveTo(puzzleArea.x, y);
    ctx.lineTo(puzzleArea.x + puzzleArea.width, y);
    ctx.stroke();
  }
  
  // 绘制拼图块放置区域
  ctx.fillStyle = piecesArea.color;
  ctx.fillRect(piecesArea.x, piecesArea.y, piecesArea.width, piecesArea.height);
  ctx.strokeStyle = '#999';
  ctx.strokeRect(piecesArea.x, piecesArea.y, piecesArea.width, piecesArea.height);
  
  // 绘制所有已放置的拼图块
  placedPieces.forEach(piece => {
    drawPuzzlePiece(piece, piece.correctX, piece.correctY);
  });
  
  // 绘制当前批次的拼图块
  currentBatchPieces.forEach(piece => {
    if (!piece.isCorrect) {
      drawPuzzlePiece(piece, piece.x, piece.y);
    }
  });
}

// 绘制单个拼图块
function drawPuzzlePiece(piece, x, y, scale = null) {
  const actualScale = scale !== null ? scale : (piece.scale || 1);
  const drawWidth = piece.width * actualScale;
  const drawHeight = piece.height * actualScale;
  
  // 清空该区域，避免之前绘制的内容残留
  ctx.clearRect(x, y, drawWidth + 1, drawHeight + 1);
  
  // 绘制拼图块
  if (piece.imageData) {
    try {
      if (actualScale === 1) {
        // 正常大小时直接绘制
        ctx.putImageData(piece.imageData, x, y);
      } else {
        // 缩小时使用临时画布处理缩放，确保图片正确显示
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        tempCanvas.width = piece.width;
        tempCanvas.height = piece.height;
        
        // 先将原始图片数据绘制到临时画布
        tempCtx.putImageData(piece.imageData, 0, 0);
        
        // 然后从临时画布缩放绘制到目标位置
        ctx.drawImage(tempCanvas, x, y, drawWidth, drawHeight);
      }
    } catch (error) {
      console.error('Error drawing image data:', error);
      // 出错时使用颜色填充作为备用
      const hue = (piece.row * gameConfig.cols + piece.col) * 360 / (gameConfig.rows * gameConfig.cols);
      ctx.fillStyle = `hsl(${hue}, 70%, 60%)`;
      ctx.fillRect(x, y, drawWidth, drawHeight);
    }
  } else {
    // 没有图片数据时绘制颜色块
    const hue = (piece.row * gameConfig.cols + piece.col) * 360 / (gameConfig.rows * gameConfig.cols);
    ctx.fillStyle = `hsl(${hue}, 70%, 60%)`;
    ctx.fillRect(x, y, drawWidth, drawHeight);
  }
  
  // 绘制拼图块边框
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, drawWidth, drawHeight);
  
  // 绘制拼图块行列坐标，根据缩放比例调整字体大小
  const fontSize = Math.max(8, 12 * actualScale);
  const circleRadius = Math.max(8, 15 * actualScale);
  
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.beginPath();
  ctx.arc(x + drawWidth / 2, y + drawHeight / 2, circleRadius, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.fillStyle = 'white';
  ctx.font = `${fontSize}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${piece.row + 1},${piece.col + 1}`, x + drawWidth / 2, y + drawHeight / 2);
}

// 检查拼图是否放在正确位置
function checkCorrectPosition(piece) {
  const tolerance = 15; // 允许的误差范围
  return (
    Math.abs(piece.x - piece.correctX) <= tolerance &&
    Math.abs(piece.y - piece.correctY) <= tolerance
  );
}

// 检查当前批次是否完成
function checkCurrentBatchComplete() {
  return currentBatchPieces.every(piece => piece.isCorrect);
}

// 加载图片并裁剪为拼图块
function loadImageToPieces(image) {
  // 确保拼图块尺寸已正确计算
  pieceWidth = puzzleArea.width / gameConfig.cols;
  pieceHeight = puzzleArea.height / gameConfig.rows;
  
  // 创建两个临时画布：一个用于边框区域，一个用于拼图区域
  const borderCanvas = document.createElement('canvas');
  const borderCtx = borderCanvas.getContext('2d');
  
  // 设置边框画布大小
  borderCanvas.width = borderArea.width;
  borderCanvas.height = borderArea.height;
  
  // 计算图片在边框区域的绘制方式（保持比例并居中）
  const imgRatio = image.width / image.height;
  const borderRatio = borderArea.width / borderArea.height;
  
  let borderDrawWidth, borderDrawHeight, borderDrawX, borderDrawY;
  
  if (imgRatio > borderRatio) {
    // 图片较宽，以高度为准
    borderDrawHeight = borderArea.height;
    borderDrawWidth = image.width * (borderDrawHeight / image.height);
    borderDrawX = (borderArea.width - borderDrawWidth) / 2;
    borderDrawY = 0;
  } else {
    // 图片较高，以宽度为准
    borderDrawWidth = borderArea.width;
    borderDrawHeight = image.height * (borderDrawWidth / image.width);
    borderDrawX = 0;
    borderDrawY = (borderArea.height - borderDrawHeight) / 2;
  }
  
  // 清空边框画布并绘制图片
  borderCtx.clearRect(0, 0, borderCanvas.width, borderCanvas.height);
  borderCtx.drawImage(image, borderDrawX, borderDrawY, borderDrawWidth, borderDrawHeight);
  
  // 保存边框区域的图片数据
  gameConfig.borderImageData = borderCtx.getImageData(0, 0, borderArea.width, borderArea.height);
  
  // 创建拼图区域的临时画布
  const puzzleCanvas = document.createElement('canvas');
  const puzzleCtx = puzzleCanvas.getContext('2d');
  
  // 设置拼图画布大小
  puzzleCanvas.width = puzzleArea.width;
  puzzleCanvas.height = puzzleArea.height;
  
  // 计算在边框画布中拼图区域的相对位置（左上角偏移量）
  const relativeX = puzzleArea.x - borderArea.x;
  const relativeY = puzzleArea.y - borderArea.y;
  
  // 将边框画布中的拼图区域内容复制到拼图画布
  puzzleCtx.drawImage(borderCanvas, 
                     relativeX, relativeY, puzzleArea.width, puzzleArea.height, 
                     0, 0, puzzleArea.width, puzzleArea.height);
  
  // 为每个拼图块裁剪对应的图片部分
  puzzlePieces.forEach(piece => {
    try {
      // 直接从拼图画布获取对应区域的图像数据
      const x = piece.col * pieceWidth;
      const y = piece.row * pieceHeight;
      const imgData = puzzleCtx.getImageData(x, y, pieceWidth, pieceHeight);
      
      // 确保数据有效
      if (imgData && imgData.width === pieceWidth && imgData.height === pieceHeight) {
        piece.imageData = imgData;
      } else {
        console.error('Invalid image data for piece', piece.id);
        piece.imageData = null;
      }
    } catch (error) {
      console.error('Error creating image data for piece', piece.id, error);
      piece.imageData = null;
    }
  });
  
  // 直接更新当前批次和已放置的拼图块图片数据
  currentBatchPieces.forEach(piece => {
    const originalPiece = puzzlePieces.find(p => p.row === piece.row && p.col === piece.col);
    if (originalPiece && originalPiece.imageData) {
      piece.imageData = originalPiece.imageData;
    }
  });
  
  placedPieces.forEach(piece => {
    const originalPiece = puzzlePieces.find(p => p.row === piece.row && p.col === piece.col);
    if (originalPiece && originalPiece.imageData) {
      piece.imageData = originalPiece.imageData;
    }
  });
  
  // 更新游戏配置中的图片引用
  gameConfig.puzzleImage = image;
  
  // 重新绘制游戏以显示新的图片
  drawGame();
}

// 鼠标按下事件 - 开始拖动
canvas.addEventListener('mousedown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;
  
  // 检查是否点击了当前批次的拼图块
  for (let i = 0; i < currentBatchPieces.length; i++) {
    const piece = currentBatchPieces[i];
    const scale = piece.scale || 1;
    const scaledWidth = piece.width * scale;
    const scaledHeight = piece.height * scale;
    
    if (!piece.isCorrect && 
        mouseX >= piece.x &&
        mouseX <= piece.x + scaledWidth &&
        mouseY >= piece.y &&
        mouseY <= piece.y + scaledHeight) {
      draggedPiece = i;
      
      // 拖动时放大到正常大小
      const oldScale = scale;
      const newScale = 1;
      const scaleRatio = newScale / oldScale;
      
      // 调整位置，确保鼠标点击的位置相对拼图块不变
      const clickRelativeX = mouseX - piece.x;
      const clickRelativeY = mouseY - piece.y;
      piece.x = mouseX - (clickRelativeX * scaleRatio);
      piece.y = mouseY - (clickRelativeY * scaleRatio);
      piece.scale = newScale;
      
      // 更新偏移量
      offsetX = mouseX - piece.x;
      offsetY = mouseY - piece.y;
      
      messageElement.textContent = '';
      drawGame(); // 立即更新显示，显示缩放后的拼图块
      break;
    }
  }
});

// 鼠标移动事件 - 拖动中
canvas.addEventListener('mousemove', (e) => {
  if (draggedPiece !== null) {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // 更新拼图块位置，确保拖动时保持正常大小
    const piece = currentBatchPieces[draggedPiece];
    piece.x = mouseX - offsetX;
    piece.y = mouseY - offsetY;
    piece.scale = 1; // 确保拖动时是正常大小
    
    // 重新绘制
    drawGame();
  }
});

// 鼠标释放事件 - 结束拖动
canvas.addEventListener('mouseup', () => {
  if (draggedPiece !== null) {
    const piece = currentBatchPieces[draggedPiece];
    
    // 检查是否放在正确位置
    if (checkCorrectPosition(piece)) {
      // 放到正确位置，固定住
      piece.x = piece.correctX;
      piece.y = piece.correctY;
      piece.isCorrect = true;
      piece.scale = 1; // 确保正确放置时是正常大小
      messageElement.textContent = `拼图 ${piece.id} 放对了！`;
      
      // 添加到已放置的拼图块列表
      placedPieces.push(piece);
      
      // 检查当前批次是否完成
      if (checkCurrentBatchComplete()) {
        setTimeout(() => {
          // 生成下一批拼图块
          generateNextBatch();
          drawGame();
        }, 500);
      }
    } else {
      // 无论是否在拼图区域内，只要位置不正确，就提示错误并将拼图块放回
      messageElement.textContent = '没放对位置哦，再试试！';
      
      // 重置位置到选择区域，并恢复缩小状态
      const originalPos = originalPiecePositions[piece.id];
      if (originalPos) {
        piece.x = originalPos.x;
        piece.y = originalPos.y;
        piece.scale = originalPos.scale; // 恢复缩小显示
      }
    }
    
    // 结束拖动
    draggedPiece = null;
    // 重新绘制
    drawGame();
  }
});

// 右键点击打开配置面板
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  configPanel.style.display = 'block';
  overlay.style.display = 'block';
});

// 关闭配置面板
closeConfigBtn.addEventListener('click', () => {
  configPanel.style.display = 'none';
  overlay.style.display = 'none';
});

// 应用配置
applyConfigBtn.addEventListener('click', () => {
  const rows = parseInt(gridRowsInput.value);
  const cols = parseInt(gridColsInput.value);
  
  if (rows >= 2 && rows <= 8 && cols >= 2 && cols <= 8) {
    gameConfig.rows = rows;
    gameConfig.cols = cols;
    
    // 检查是否有新上传的图片
    const file = imageUpload.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          gameConfig.puzzleImage = img;
          
          // 先初始化游戏以设置正确的拼图块大小
          initGame();
          
          // 然后加载图片到拼图块
          loadImageToPieces(img);
          
          configPanel.style.display = 'none';
          overlay.style.display = 'none';
          imageUpload.value = ''; // 重置文件输入
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    } else {
      // 没有新图片，仍然使用之前的图片（如果有）
      initGame();
      if (gameConfig.puzzleImage) {
        loadImageToPieces(gameConfig.puzzleImage);
      }
      configPanel.style.display = 'none';
      overlay.style.display = 'none';
    }
  } else {
    messageElement.textContent = '请输入有效的行列数（2-8之间）';
  }
});

// 点击遮罩层关闭配置面板
overlay.addEventListener('click', () => {
  configPanel.style.display = 'none';
  overlay.style.display = 'none';
});

// 注意：初始化游戏的逻辑现在在index.html中的DOMContentLoaded事件中处理
