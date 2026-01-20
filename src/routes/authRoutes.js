import express from "express";
import User from "../models/User.js";
import jwt from "jsonwebtoken";

const router = express.Router();

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "15d" });
};

router.post("/register", async (req, res) => {
  try {
    const { login, loginType, password, name, surname } = req.body;

    if (!login || !loginType || !password || !name || !surname) {
      return res.status(400).json({ message: "Campos obrigatórios ausentes" });
    }
    if (loginType == "phone" && login.length != 11) {
      return res.status(400).json({ message: "Tamanho de telefone inválido" });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Senha deve ter ao menos 8 caracteres" });
    }
    if (name.length < 3 || surname.length < 3) {
      return res
        .status(400)
        .json({ message: "Nome e sobrenome devem ao menos 3 caracteres" });
    }

    const existingUser = await User.findOne({ login });
    if (existingUser)
      return res
        .status(400)
        .json({ message: "Usuário já existente com esse Login" });

    const profilePicture = `https://api.dicebear.com/9.x/shapes/png?seed=${name}`;

    const user = new User({
      login,
      loginType,
      password,
      name,
      surname,
      profilePicture,
    });

    await user.save();

    const token = generateToken(user._id);

    res.status(201).json({
      token,
      user: {
        id: user._id,
        login: user.login,
        loginType: user.loginType,
        name: user.name,
        surname: user.surname,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    console.log("Erro na rota de registro: ", error);
    req.status(500).json({ message: "Internal server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { login, loginType, password } = req.body;

    if (!login || !loginType || !password) {
      return res.status(400).json({ message: "Campos obrigatórios ausentes" });
    }

    const user = await User.findOne({ login });
    if (!user)
      return res.status(400).json({ message: "Credenciais inválidas" });

    const isPasswordCorrect = await user.comparePassword(password);
    if (!isPasswordCorrect)
      return res.status(400).json({ message: "Credenciais inválidas" });

    const token = generateToken(user._id);

    res.status(201).json({
      token,
      user: {
        id: user._id,
        login: user.login,
        loginType: user.loginType,
        name: user.name,
        surname: user.surname,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    console.log("Erro na rota de login: ", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/update/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const { name, surname, password, currentPassword } = req.body;

    // Verificar se o usuário existe
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    // Objeto para armazenar campos a serem atualizados
    const updateFields = {};

    // Validar e adicionar nome se fornecido
    if (name !== undefined) {
      if (name.length < 3) {
        return res
          .status(400)
          .json({ message: "Nome deve ter ao menos 3 caracteres" });
      }
      updateFields.name = name;
      // Atualizar profilePicture se o nome mudar
      updateFields.profilePicture = `https://api.dicebear.com/9.x/shapes/png?seed=${name}`;
    }

    // Validar e adicionar sobrenome se fornecido
    if (surname !== undefined) {
      if (surname.length < 3) {
        return res
          .status(400)
          .json({ message: "Sobrenome deve ter ao menos 3 caracteres" });
      }
      updateFields.surname = surname;
    }

    // Validar e atualizar senha se fornecida
    if (password !== undefined) {
      if (!currentPassword) {
        return res
          .status(400)
          .json({ message: "Senha atual é obrigatória para alterar a senha" });
      }

      // Verificar senha atual
      const isPasswordCorrect = await user.comparePassword(currentPassword);
      if (!isPasswordCorrect) {
        return res.status(400).json({ message: "Senha atual incorreta" });
      }

      if (password.length < 8) {
        return res
          .status(400)
          .json({ message: "Nova senha deve ter ao menos 8 caracteres" });
      }

      updateFields.password = password;
    }

    // Verificar se há campos para atualizar
    if (Object.keys(updateFields).length === 0) {
      return res
        .status(400)
        .json({ message: "Nenhum campo válido para atualizar" });
    }

    // Atualizar usuário
    Object.assign(user, updateFields);
    await user.save();

    res.status(200).json({
      message: "Usuário atualizado com sucesso",
      user: {
        id: user._id,
        login: user.login,
        loginType: user.loginType,
        name: user.name,
        surname: user.surname,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    console.log("Erro na rota de atualização: ", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
