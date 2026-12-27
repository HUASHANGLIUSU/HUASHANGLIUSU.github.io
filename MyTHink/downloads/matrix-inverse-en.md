# Inverting a 2 × 2 matrix

## Step 1 · Check the determinant

Given $A=\begin{pmatrix}a & b \\ c & d\end{pmatrix}$, find its determinant.

$$
\det A=ad-bc
$$

A square matrix is invertible if and only if its determinant is ==nonzero==.

## Step 2 · Find the inverse

Swap the diagonal entries, change the signs of the other two entries, then divide the resulting matrix by the determinant.

$$
A^{-1}=\frac{1}{ad-bc}\begin{pmatrix}d & -b \\ -c & a\end{pmatrix}
$$

## Quick practice

Given $B=\begin{pmatrix}2 & 1 \\ 1 & 3\end{pmatrix}$, find its inverse and check your answer by multiplication.

$$
B^{-1}=\frac{1}{5}\begin{pmatrix}3 & -1 \\ -1 & 2\end{pmatrix}
$$

The product $B B^{-1}$ should equal the ==2 × 2 identity matrix==.
