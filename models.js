import { DataTypes, Sequelize, STRING } from "sequelize";


const db = new Sequelize({
    dialect: 'sqlite',
    storage: './storage/storage.sqlite'
})

const Users = db.define('users', {
    username: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    img: {
        type: DataTypes.STRING,
        allowNull: true
    },
    isAdmin: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: 0
    }
})

const Posts = db.define('posts', {
    title:{
        type: DataTypes.STRING,
        allowNull: false
    },
    description: {
        type: DataTypes.STRING,
        allowNull: false
    },
    text: {
        type: DataTypes.STRING,
        allowNull: false
    },
    img: {
        type: DataTypes.STRING,
        allowNull: false
    }
})

Users.hasMany(Posts);
Posts.belongsTo(Users);

export {db, Users, Posts}
