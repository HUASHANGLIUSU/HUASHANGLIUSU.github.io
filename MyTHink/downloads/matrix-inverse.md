# 二阶矩阵求逆

## 第一步　判断是否可逆

已知 $A=\begin{pmatrix}a & b \\ c & d\end{pmatrix}$，请写出行列式的计算公式。

$$
\det A=ad-bc
$$

矩阵可逆的充要条件是它的行列式 ==不为零==。

## 第二步　求逆矩阵

当矩阵可逆时，交换主对角线上的两个元素，另两个元素变号，再除以行列式。

$$
A^{-1}=\frac{1}{ad-bc}\begin{pmatrix}d & -b \\ -c & a\end{pmatrix}
$$

## 随堂练习

取 $B=\begin{pmatrix}2 & 1 \\ 1 & 3\end{pmatrix}$，求它的逆矩阵，并用矩阵乘法检验。

$$
B^{-1}=\frac{1}{5}\begin{pmatrix}3 & -1 \\ -1 & 2\end{pmatrix}
$$

检验时，$B B^{-1}$ 应当等于 ==二阶单位矩阵==。
